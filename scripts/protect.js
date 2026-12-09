
const fs = require("fs-extra");
const path = require("path");
const { minify: terserMinify } = require("terser");
const JavaScriptObfuscator = require("javascript-obfuscator");
const { minify: minifyHtml } = require("html-minifier-terser");
const CleanCSS = require("clean-css");

const ROOT = fs.realpathSync(process.cwd());
const MANIFEST_FILE = path.join(ROOT, "protection-list.json");

const SUPPORTED_EXTENSIONS = new Set([
  ".html",
  ".css",
  ".js",
  ".json"
]);

const EXCLUDED_DIRECTORIES = new Set([
  ".git",
  ".github",
  "node_modules",
  "scripts"
]);

/*
 * ==========================================================
 * READ PROTECTION MANIFEST
 * ==========================================================
 *
 * protection-list.json format:
 *
 * {
 *   "files": [
 *     "village1/index.html",
 *     "village1/market.html",
 *     "village1/manifest.json",
 *     "village1/sw.js",
 *     "village1/apps.json"
 *   ]
 * }
 *
 * Only files listed here will be processed.
 * No repository-wide discovery is performed.
 */

async function readProtectionManifest() {
  if (!(await fs.pathExists(MANIFEST_FILE))) {
    throw new Error(
      "protection-list.json was not found. Protection cannot continue."
    );
  }

  const source = await fs.readFile(
    MANIFEST_FILE,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error("protection-list.json is empty.");
  }

  let manifest;

  try {
    manifest = JSON.parse(source);
  } catch (error) {
    throw new Error(
      `Invalid protection-list.json: ${error.message}`
    );
  }

  if (
    !manifest ||
    typeof manifest !== "object" ||
    !Array.isArray(manifest.files)
  ) {
    throw new Error(
      'protection-list.json must contain a "files" array.'
    );
  }

  if (manifest.files.length === 0) {
    throw new Error(
      "The protection manifest contains no files."
    );
  }

  return manifest.files;
}

/*
 * ==========================================================
 * FILE PATH VALIDATION
 * ==========================================================
 */

function normalizeRelativePath(file) {
  if (typeof file !== "string" || !file.trim()) {
    throw new Error("Invalid empty file path in protection manifest.");
  }

  const normalized = file.trim().replace(/\\/g, "/");

  if (
    normalized.startsWith("/") ||
    /^[a-zA-Z]:/.test(normalized)
  ) {
    throw new Error(
      `Absolute paths are not permitted: ${file}`
    );
  }

  const parts = normalized.split("/");

  if (
    parts.length < 2 ||
    parts.some(part =>
      !part ||
      part === "." ||
      part === ".."
    )
  ) {
    throw new Error(
      `Invalid generated village file path: ${file}`
    );
  }

  if (
    parts.some(part =>
      EXCLUDED_DIRECTORIES.has(part) ||
      part.startsWith(".")
    )
  ) {
    throw new Error(
      `Excluded directory or hidden path: ${file}`
    );
  }

  const extension = path.posix.extname(normalized).toLowerCase();

  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error(
      `Unsupported file extension: ${file}`
    );
  }

  return normalized;
}

/*
 * Resolve paths safely and reject symbolic links
 * or paths outside the repository.
 */

async function resolveSafeFile(relativePath) {
  const fullPath = path.resolve(
    ROOT,
    ...relativePath.split("/")
  );

  if (
    fullPath !== ROOT &&
    !fullPath.startsWith(ROOT + path.sep)
  ) {
    throw new Error(
      `File is outside repository: ${relativePath}`
    );
  }

  if (!(await fs.pathExists(fullPath))) {
    throw new Error(
      `Protection target does not exist: ${relativePath}`
    );
  }

  const stat = await fs.lstat(fullPath);

  if (stat.isSymbolicLink()) {
    throw new Error(
      `Symbolic links cannot be protected: ${relativePath}`
    );
  }

  if (!stat.isFile()) {
    throw new Error(
      `Protection target is not a regular file: ${relativePath}`
    );
  }

  const realPath = await fs.realpath(fullPath);

  if (
    realPath !== ROOT &&
    !realPath.startsWith(ROOT + path.sep)
  ) {
    throw new Error(
      `Resolved file is outside repository: ${relativePath}`
    );
  }

  return fullPath;
}

/*
 * ==========================================================
 * VALIDATE ALL TARGETS BEFORE PROCESSING
 * ==========================================================
 */

async function getTargetFiles() {
  console.log("Reading protection-list.json...");

  const entries = await readProtectionManifest();

  const files = [
    ...new Set(
      entries.map(normalizeRelativePath)
    )
  ].sort();

  if (files.length === 0) {
    throw new Error("No valid protection targets were found.");
  }

  console.log(`Files listed in manifest: ${files.length}`);

  // Validate every file before modifying any file.
  for (const file of files) {
    await resolveSafeFile(file);
  }

  console.log("All protection targets verified.");

  return files;
}

/*
 * ==========================================================
 * FORCE ONE PHYSICAL LINE
 * ==========================================================
 */

function forceOneLine(content) {
  return String(content)
    .replace(/\r\n/g, " ")
    .replace(/\r/g, " ")
    .replace(/\n/g, " ")
    .trim();
}

/*
 * ==========================================================
 * ATOMIC WRITE
 * ==========================================================
 */

async function atomicWrite(file, content) {
  const tempFile = `${file}.protect.tmp`;

  try {
    await fs.writeFile(
      tempFile,
      content,
      "utf8"
    );

    const stat = await fs.stat(tempFile);

    if (!stat.size) {
      throw new Error(
        `Generated empty output: ${file}`
      );
    }

    await fs.move(tempFile, file, {
      overwrite: true
    });
  } catch (error) {
    await fs.remove(tempFile).catch(() => {});
    throw error;
  }
}

/*
 * ==========================================================
 * OUTPUT VERIFICATION
 * ==========================================================
 */

async function verifyOutput(file, type) {
  if (!(await fs.pathExists(file))) {
    throw new Error(
      `Protected output is missing: ${file}`
    );
  }

  const source = await fs.readFile(
    file,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error(
      `Protected output is empty: ${file}`
    );
  }

  if (
    source.includes("\n") ||
    source.includes("\r")
  ) {
    throw new Error(
      `Protected output is not one physical line: ${file}`
    );
  }

  if (type === "JSON") {
    try {
      JSON.parse(source);
    } catch (error) {
      throw new Error(
        `Protected JSON is invalid: ${file}\n${error.message}`
      );
    }
  }
}

/*
 * ==========================================================
 * JAVASCRIPT — TERSER + OBFUSCATOR
 * ==========================================================
 */

async function protectJavaScript(file) {
  const fullPath = await resolveSafeFile(file);
  const fileName = path.basename(file).toLowerCase();

  console.log(`JS     : ${file}`);

  const source = await fs.readFile(
    fullPath,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error(
      `JavaScript file is empty: ${file}`
    );
  }

  /*
   * STEP 1 — TERSER MINIFICATION
   */

  const terserResult = await terserMinify(source, {
    ecma: 2022,

    compress: {
      passes: 3,
      dead_code: true,
      drop_debugger: true,
      conditionals: true,
      evaluate: true,
      booleans: true,
      loops: true,
      unused: true,
      hoist_funs: true,
      if_return: true,
      join_vars: true,
      reduce_funcs: true,
      reduce_vars: true,
      sequences: true,
      side_effects: true,
      switches: true,
      typeofs: true,

      unsafe: false,
      unsafe_arrows: false,
      unsafe_comps: false,
      unsafe_Function: false,
      unsafe_math: false,
      unsafe_methods: false,
      unsafe_proto: false,
      unsafe_regexp: false,
      unsafe_undefined: false
    },

    mangle: {
      toplevel: false,
      keep_classnames: false,
      keep_fnames: false,
      safari10: false
    },

    format: {
      comments: false,
      beautify: false,
      semicolons: true
    },

    sourceMap: false
  });

  if (!terserResult.code) {
    throw new Error(
      `Terser failed: ${file}`
    );
  }

  /*
   * SERVICE WORKER
   *
   * sw.js receives Terser minification only.
   * It is intentionally not obfuscated.
   */

  if (fileName === "sw.js") {
    const finalCode = forceOneLine(
      terserResult.code
    );

    await atomicWrite(
      fullPath,
      finalCode
    );

    await verifyOutput(
      fullPath,
      "JavaScript"
    );

    console.log(`MINIFIED SW: ${file}`);
    return;
  }

  /*
   * STEP 2 — STRONG JAVASCRIPT OBFUSCATION
   */

  const obfuscated = JavaScriptObfuscator.obfuscate(
    terserResult.code,
    {
      compact: true,

      simplify: true,

      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 0.75,

      deadCodeInjection: true,
      deadCodeInjectionThreshold: 0.20,

      identifierNamesGenerator: "hexadecimal",
      renameGlobals: false,

      stringArray: true,
      stringArrayCallsTransform: true,
      stringArrayCallsTransformThreshold: 0.75,

      stringArrayEncoding: [
        "base64"
      ],

      stringArrayIndexShift: true,
      stringArrayRotate: true,
      stringArrayShuffle: true,

      stringArrayWrappersCount: 5,
      stringArrayWrappersChainedCalls: true,
      stringArrayWrappersParametersMaxCount: 5,
      stringArrayWrappersType: "variable",

      stringArrayThreshold: 1,

      splitStrings: true,
      splitStringsChunkLength: 8,

      transformObjectKeys: true,

      unicodeEscapeSequence: true,

      target: "browser",

      debugProtection: false,
      disableConsoleOutput: false,

      selfDefending: true,

      sourceMap: false
    }
  );

  const protectedCode = obfuscated.getObfuscatedCode();

  if (!protectedCode || !protectedCode.trim()) {
    throw new Error(
      `Obfuscator produced empty output: ${file}`
    );
  }

  const finalCode = forceOneLine(
    protectedCode
  );

  await atomicWrite(
    fullPath,
    finalCode
  );

  await verifyOutput(
    fullPath,
    "JavaScript"
  );

  console.log(`PROTECTED: ${file}`);
}

/*
 * ==========================================================
 * CSS OPTIMIZATION
 * ==========================================================
 */

async function optimizeCSS(file) {
  const fullPath = await resolveSafeFile(file);

  console.log(`CSS    : ${file}`);

  const source = await fs.readFile(
    fullPath,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error(
      `CSS file is empty: ${file}`
    );
  }

  const result = new CleanCSS({
    level: {
      1: {
        all: true
      },

      2: {
        all: true
      }
    },

    rebase: false,
    sourceMap: false
  }).minify(source);

  if (result.errors.length) {
    throw new Error(
      `CSS optimization failed for ${file}:\n${result.errors.join("\n")}`
    );
  }

  if (!result.styles || !result.styles.trim()) {
    throw new Error(
      `CSS optimization produced empty output: ${file}`
    );
  }

  const finalCSS = forceOneLine(
    result.styles
  );

  await atomicWrite(
    fullPath,
    finalCSS
  );

  await verifyOutput(
    fullPath,
    "CSS"
  );

  console.log(`OPTIMIZED: ${file}`);
}

/*
 * ==========================================================
 * HTML OPTIMIZATION
 * ==========================================================
 */

async function optimizeHTML(file) {
  const fullPath = await resolveSafeFile(file);

  console.log(`HTML   : ${file}`);

  const source = await fs.readFile(
    fullPath,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error(
      `HTML file is empty: ${file}`
    );
  }

  const output = await minifyHtml(source, {
    collapseWhitespace: true,
    collapseInlineTagWhitespace: true,

    removeComments: true,
    removeRedundantAttributes: true,
    removeScriptTypeAttributes: true,
    removeStyleLinkTypeAttributes: true,
    removeEmptyAttributes: true,

    useShortDoctype: true,

    minifyCSS: true,
    minifyJS: true,

    keepClosingSlash: true,

    removeOptionalTags: false,
    sortAttributes: false,
    sortClassName: false,
    caseSensitive: true,

    decodeEntities: false
  });

  if (!output || !output.trim()) {
    throw new Error(
      `HTML optimization produced empty output: ${file}`
    );
  }

  const finalHTML = forceOneLine(output);

  await atomicWrite(
    fullPath,
    finalHTML
  );

  await verifyOutput(
    fullPath,
    "HTML"
  );

  console.log(`OPTIMIZED: ${file}`);
}

/*
 * ==========================================================
 * JSON COMPRESSION
 * ==========================================================
 */

async function optimizeJSON(file) {
  const fullPath = await resolveSafeFile(file);

  console.log(`JSON   : ${file}`);

  const source = await fs.readFile(
    fullPath,
    "utf8"
  );

  if (!source.trim()) {
    throw new Error(
      `JSON file is empty: ${file}`
    );
  }

  let parsed;

  try {
    parsed = JSON.parse(source);
  } catch (error) {
    throw new Error(
      `Invalid JSON: ${file}\n${error.message}`
    );
  }

  let output;

  try {
    output = JSON.stringify(parsed);
  } catch (error) {
    throw new Error(
      `JSON compression failed for ${file}\n${error.message}`
    );
  }

  if (!output || !output.trim()) {
    throw new Error(
      `JSON compression produced empty output: ${file}`
    );
  }

  const finalJSON = forceOneLine(output);

  await atomicWrite(
    fullPath,
    finalJSON
  );

  await verifyOutput(
    fullPath,
    "JSON"
  );

  console.log(`COMPRESSED: ${file}`);
}

/*
 * ==========================================================
 * MAIN
 * ==========================================================
 */

async function main() {
  console.log("");
  console.log("================================================");
  console.log("       VIDHWAAN TARGETED FRONTEND PROTECTION");
  console.log("================================================");
  console.log("");

  const files = await getTargetFiles();

  const grouped = {
    html: [],
    css: [],
    js: [],
    json: []
  };

  for (const file of files) {
    const extension = path.extname(file).toLowerCase();

    if (extension === ".html") {
      grouped.html.push(file);
    } else if (extension === ".css") {
      grouped.css.push(file);
    } else if (extension === ".js") {
      grouped.js.push(file);
    } else if (extension === ".json") {
      grouped.json.push(file);
    }
  }

  const serviceWorkers = grouped.js.filter(
    file =>
      path.basename(file).toLowerCase() === "sw.js"
  );

  const obfuscatedJS = grouped.js.filter(
    file =>
      path.basename(file).toLowerCase() !== "sw.js"
  );

  const totalFiles = files.length;

  console.log("");
  console.log(`HTML files            : ${grouped.html.length}`);
  console.log(`CSS files             : ${grouped.css.length}`);
  console.log(`JavaScript files      : ${grouped.js.length}`);
  console.log(`JSON files            : ${grouped.json.length}`);
  console.log(`JS to obfuscate       : ${obfuscatedJS.length}`);
  console.log(`Service workers       : ${serviceWorkers.length}`);
  console.log(`Total target files    : ${totalFiles}`);
  console.log("");

  /*
   * HTML
   */

  for (const file of grouped.html) {
    await optimizeHTML(file);
  }

  /*
   * CSS
   */

  for (const file of grouped.css) {
    await optimizeCSS(file);
  }

  /*
   * JavaScript
   *
   * Normal JS: Terser + Obfuscator
   * sw.js: Terser only
   */

  for (const file of grouped.js) {
    await protectJavaScript(file);
  }

  /*
   * JSON
   */

  for (const file of grouped.json) {
    await optimizeJSON(file);
  }

  /*
   * FINAL VERIFICATION
   */

  console.log("");
  console.log("Running final verification...");
  console.log("");

  for (const file of files) {
    const extension = path.extname(file).toLowerCase();

    let type = "Other";

    if (extension === ".html") {
      type = "HTML";
    } else if (extension === ".css") {
      type = "CSS";
    } else if (extension === ".js") {
      type = "JavaScript";
    } else if (extension === ".json") {
      type = "JSON";
    }

    await verifyOutput(
      await resolveSafeFile(file),
      type
    );
  }

  console.log("");
  console.log("================================================");
  console.log("       ONE-LINE VERIFICATION PASSED");
  console.log("================================================");
  console.log("");

  console.log("TARGETED PROTECTION COMPLETE");
  console.log("");

  console.log(`HTML optimized       : ${grouped.html.length}`);
  console.log(`CSS optimized        : ${grouped.css.length}`);
  console.log(`JS obfuscated        : ${obfuscatedJS.length}`);
  console.log(`SW minified only     : ${serviceWorkers.length}`);
  console.log(`JSON compressed      : ${grouped.json.length}`);
  console.log(`Total protected      : ${totalFiles}`);
  console.log("");

  console.log(
    "Only files listed in protection-list.json were processed."
  );
}

/*
 * ==========================================================
 * ERROR HANDLING
 * ==========================================================
 */

main().catch(error => {
  console.error("");
  console.error("================================================");
  console.error("       FRONTEND PROTECTION FAILED");
  console.error("================================================");
  console.error("");

  console.error(error);

  console.error("");

  process.exit(1);
});
