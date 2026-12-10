
/* =========================================================
   VIDHWAAN GLOBAL TECHNOLOGY PLATFORM
   APP.JS
   CORPORATE PRODUCTION VERSION
========================================================= */


/* =========================================================
   01. ELEMENTS
========================================================= */

const installBtn =
  document.getElementById("installBtn");

const backButton =
  document.getElementById("backButton");

const appsGrid =
  document.getElementById("appsGrid");

const featuredApp =
  document.getElementById("featuredApp");

const notificationsFeed =
  document.getElementById("notificationsFeed");

const governmentGrid =
  document.getElementById("governmentGrid");

const tollGrid =
  document.getElementById("tollGrid");

const videosGrid =
  document.getElementById("videosGrid");


/* =========================================================
   02. SECURITY AND DATA UTILITIES
========================================================= */

const utils = (() => {

  /*
   * Escape HTML text and attributes.
   */

  function escapeHTML(value) {

    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  }


  /*
   * Validate external navigation URLs.
   */

  function safeURL(value) {

    const input =
      String(value ?? "").trim();

    if (!input) {
      return "";
    }

    try {

      const url =
        new URL(input, window.location.href);

      if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
      ) {

        return "";

      }

      return url.href;

    }

    catch {

      return "";

    }

  }


  /*
   * Validate image URLs.
   * Supports absolute HTTP(S) and safe
   * relative paths used by the app data.
   */

  function safeImageURL(value) {

    const input =
      String(value ?? "").trim();

    if (!input) {
      return "/icons/icon-192.png";
    }

    try {

      const url =
        new URL(input, window.location.href);

      if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
      ) {

        return "/icons/icon-192.png";

      }

      return url.href;

    }

    catch {

      return "/icons/icon-192.png";

    }

  }


  /*
   * Validate telephone numbers.
   */

  function safePhone(value) {

    const phone =
      String(value ?? "").trim();

    if (!phone) {
      return "";
    }

    const cleaned =
      phone.replace(/[^\d+*#,;]/g, "");

    if (
      !cleaned ||
      !/^[+\d*#,;]+$/.test(cleaned)
    ) {

      return "";

    }

    return cleaned;

  }


  /*
   * Return safe text.
   */

  function text(value, fallback = "") {

    const result =
      String(value ?? "").trim();

    return escapeHTML(
      result || fallback
    );

  }


  /*
   * Validate a YouTube video ID.
   */

  function validVideoId(value) {

    return /^[a-zA-Z0-9_-]{11}$/.test(
      String(value ?? "")
    );

  }


  return {

    escapeHTML,
    safeURL,
    safeImageURL,
    safePhone,
    text,
    validVideoId

  };

})();


/* =========================================================
   03. CARD RENDERERS
========================================================= */

const render = (() => {


  /* -----------------------------------------
     APPLICATION / GOVERNMENT CARD
  ----------------------------------------- */

  const card = (item, buttonText) => {

    const icon =
      utils.safeImageURL(item.icon);

    const name =
      utils.text(item.name, "Untitled");

    const category =
      utils.text(item.category, "SERVICE");

    const description =
      utils.text(item.description);

    const url =
      utils.safeURL(item.url);


    return `

      <article class="appCard">

        <div class="appCardGlow"></div>

        <img
          src="${icon}"
          alt="${name}"
          class="appIcon"
          loading="lazy"
          decoding="async"
        >

        <div class="appInfo">

          <div class="appTag">
            ${category}
          </div>

          <h3>${name}</h3>

          <p>${description}</p>

          <div class="cardButtons">

            ${
              url
                ? `
                  <button
                    class="openCardBtn"
                    type="button"
                    data-url="${utils.escapeHTML(url)}"
                  >
                    ${buttonText}
                  </button>
                `
                : ""
            }

          </div>

        </div>

      </article>

    `;

  };


  return {


    /* -------------------------------------
       APPLICATION
    ------------------------------------- */

    app(item) {

      return card(
        item,
        "Open App"
      );

    },


    /* -------------------------------------
       GOVERNMENT SERVICE
    ------------------------------------- */

    government(item) {

      return card(
        item,
        "Open Service"
      );

    },


    /* -------------------------------------
       EMERGENCY / IMPORTANT NUMBER
    ------------------------------------- */

    toll(item) {

      const number =
        utils.safePhone(item.number);

      const icon =
        utils.text(item.icon, "CONTACT");

      const title =
        utils.text(item.title, "Important Contact");

      const description =
        utils.text(item.description);

      return `

        <article
          class="appCard"
          ${
            number
              ? `
                data-phone="${utils.escapeHTML(number)}"
                role="button"
                tabindex="0"
                aria-label="Call ${utils.escapeHTML(number)}"
              `
              : ""
          }
        >

          <div class="appCardGlow"></div>

          <div class="appInfo">

            <div class="appTag">
              ${icon}
            </div>

            <h3>${title}</h3>

            <p>${description}</p>

            <div class="cardButtons">

              ${
                number
                  ? `
                    <button
                      class="launchButton"
                      type="button"
                      tabindex="-1"
                    >
                      Call ${utils.escapeHTML(number)}
                    </button>
                  `
                  : ""
              }

            </div>

          </div>

        </article>

      `;

    },


    /* -------------------------------------
       FEATURED APPLICATION
    ------------------------------------- */

    featured(item) {

      const icon =
        utils.safeImageURL(item.icon);

      const name =
        utils.text(item.name, "Featured App");

      const badge =
        utils.text(item.badge, "FEATURED");

      const description =
        utils.text(item.description);

      const url =
        utils.safeURL(item.url);


      return `

        <article class="featuredCard">

          <div class="featuredGlow"></div>

          <div class="featuredImageWrap">

            <img
              src="${icon}"
              alt="${name}"
              loading="eager"
              decoding="async"
            >

          </div>

          <div class="featuredContent">

            <div class="featuredBadge">
              ${badge}
            </div>

            <h3>${name}</h3>

            <p>${description}</p>

            <div class="cardButtons">

              ${
                url
                  ? `
                    <button
                      class="launchButton"
                      type="button"
                      data-url="${utils.escapeHTML(url)}"
                    >
                      Open Experience
                    </button>
                  `
                  : ""
              }

            </div>

          </div>

        </article>

      `;

    },


    /* -------------------------------------
       NOTIFICATION
    ------------------------------------- */

    notification(item) {

      const url =
        utils.safeURL(item.url);

      const badge =
        utils.text(item.badge, "UPDATE");

      const time =
        utils.text(item.time, "NOW");

      const title =
        utils.text(item.title, "Announcement");

      const description =
        utils.text(item.description);


      return `

        <article
          class="notificationCard"
          ${
            url
              ? `
                data-url="${utils.escapeHTML(url)}"
                role="link"
                tabindex="0"
              `
              : ""
          }
        >

          <div class="notificationGlow"></div>

          <div class="notificationTop">

            <div class="notificationBadge">
              ${badge}
            </div>

            <div class="notificationTime">
              ${time}
            </div>

          </div>

          <h3>${title}</h3>

          <p>${description}</p>

        </article>

      `;

    },


    /* -------------------------------------
       YOUTUBE VIDEO / SHORT
    ------------------------------------- */

    video(item) {

      const youtubeUrl =
        String(item.youtube || "").trim();

      if (!youtubeUrl) {
        return "";
      }


      let videoId = "";

      let isShort = false;


      try {

        const url =
          new URL(youtubeUrl);


        const hostname =
          url.hostname.toLowerCase();


        const validHosts = [

          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "youtu.be",
          "www.youtu.be"

        ];


        if (!validHosts.includes(hostname)) {

          console.warn(
            "Unsupported video URL:",
            youtubeUrl
          );

          return "";

        }


        const parts =
          url.pathname
            .split("/")
            .filter(Boolean);


        /* YouTube Shorts */

        if (
          hostname.includes("youtube.com") &&
          parts[0] === "shorts" &&
          parts[1]
        ) {

          videoId =
            parts[1];

          isShort = true;

        }


        /* Normal YouTube watch URL */

        if (
          !videoId &&
          hostname.includes("youtube.com") &&
          url.pathname === "/watch"
        ) {

          videoId =
            url.searchParams.get("v") || "";

        }


        /* YouTube embed URL */

        if (
          !videoId &&
          hostname.includes("youtube.com") &&
          parts[0] === "embed" &&
          parts[1]
        ) {

          videoId =
            parts[1];

        }


        /* Shortened youtu.be URL */

        if (
          !videoId &&
          (
            hostname === "youtu.be" ||
            hostname === "www.youtu.be"
          )
        ) {

          videoId =
            parts[0] || "";

        }

      }

      catch (error) {

        console.warn(
          "Invalid YouTube URL:",
          youtubeUrl,
          error
        );

        return "";

      }


      videoId =
        videoId
          .split("?")[0]
          .split("&")[0]
          .trim();


      if (!utils.validVideoId(videoId)) {

        console.warn(
          "Invalid YouTube video ID:",
          videoId
        );

        return "";

      }


      const title =
        utils.text(item.title, "VIDHWAAN Video");

      const description =
        utils.text(item.description);


      /*
       * Privacy-enhanced YouTube player.
       * The iframe is created only after
       * the visitor clicks the poster.
       */

      const embedUrl =
        "https://www.youtube-nocookie.com/embed/" +
        encodeURIComponent(videoId) +
        "?autoplay=1" +
        "&playsinline=1" +
        "&rel=0" +
        "&modestbranding=1";


      const thumbnail =
        "https://i.ytimg.com/vi/" +
        encodeURIComponent(videoId) +
        "/hqdefault.jpg";


      return `

        <article
          class="videoCard ${
            isShort
              ? "videoCardShort"
              : "videoCardNormal"
          }"
          data-video-id="${videoId}"
          data-video-src="${embedUrl}"
        >

          <div class="videoPlayerWrap">

            <button
              class="videoPoster"
              type="button"
              aria-label="Play ${title}"
            >

              <img
                src="${thumbnail}"
                alt=""
                class="videoThumbnail"
                loading="lazy"
                decoding="async"
              >

              <span
                class="videoPlayButton"
                aria-hidden="true"
              >
                ▶
              </span>

            </button>

          </div>

          <div class="videoContent">

            ${
              item.title
                ? `
                  <h3>${title}</h3>
                `
                : ""
            }

            ${
              item.description
                ? `
                  <p>${description}</p>
                `
                : ""
            }

          </div>

        </article>

      `;

    }

  };

})();


/* =========================================================
   04. LOAD VILLAGE APPLICATION DATA
========================================================= */

async function loadData() {

  try {

    const response =
      await fetch("apps.json", {

        cache: "no-store"

      });


    if (!response.ok) {

      throw new Error(
        `apps.json returned HTTP ${response.status}`
      );

    }


    const data =
      await response.json();


    if (!Array.isArray(data)) {

      throw new Error(
        "Invalid apps.json format. Expected an array."
      );

    }


    /* -------------------------------------
       HTML BUFFERS
    ------------------------------------- */

    let featuredHtml = "";

    let appsHtml = "";

    let governmentHtml = "";

    let tollHtml = "";

    let notificationHtml = "";

    let videosHtml = "";


    /* -------------------------------------
       DATA COUNTERS
    ------------------------------------- */

    let applicationCount = 0;

    let governmentCount = 0;

    let tollCount = 0;

    let notificationCount = 0;

    let videoCount = 0;


    /* -------------------------------------
       SINGLE DATA PASS
    ------------------------------------- */

    for (const item of data) {

      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
      ) {

        continue;

      }


      /* VIDEOS */

      if (item.type === "video") {

        const html =
          render.video(item);

        if (html) {

          videosHtml += html;

          videoCount++;

        }

        continue;

      }


      /* NOTIFICATIONS */

      if (item.time !== undefined) {

        notificationHtml +=
          render.notification(item);

        notificationCount++;

        continue;

      }


      /* EMERGENCY / IMPORTANT NUMBERS */

      if (item.number !== undefined) {

        tollHtml +=
          render.toll(item);

        tollCount++;

        continue;

      }


      /* APPLICATIONS */

      if (item.featured !== undefined) {

        appsHtml +=
          render.app(item);

        applicationCount++;


        if (item.featured === true) {

          featuredHtml =
            render.featured(item);

        }

        continue;

      }


      /* GOVERNMENT SERVICES */

      governmentHtml +=
        render.government(item);

      governmentCount++;

    }


    /* -------------------------------------
       RENDER CONTENT
    ------------------------------------- */

    if (featuredApp) {

      featuredApp.innerHTML =
        featuredHtml;

    }


    if (appsGrid) {

      appsGrid.innerHTML =
        appsHtml;

    }


    if (governmentGrid) {

      governmentGrid.innerHTML =
        governmentHtml;

    }


    if (tollGrid) {

      tollGrid.innerHTML =
        tollHtml;

    }


    if (notificationsFeed) {

      notificationsFeed.innerHTML =
        notificationHtml;

    }


    if (videosGrid) {

      videosGrid.innerHTML =
        videosHtml;

    }


    /* -------------------------------------
       SUCCESS REPORT
    ------------------------------------- */

    console.info(
      "VIDHWAAN Digital Platform loaded successfully:",
      {

        totalItems: data.length,

        applications: applicationCount,

        governmentServices: governmentCount,

        emergencyContacts: tollCount,

        notifications: notificationCount,

        videos: videoCount

      }
    );

  }


  catch (error) {

    console.error(
      "VIDHWAAN platform data loading failed:",
      error
    );

  }

}


/* =========================================================
   05. PWA INSTALLATION
========================================================= */

let deferredPrompt = null;


/* -----------------------------------------
   CHECK PWA INSTALLATION
----------------------------------------- */

function isPWAInstalled() {

  return (

    window.matchMedia(
      "(display-mode: standalone)"
    ).matches ||

    window.navigator.standalone === true

  );

}


/* =========================================================
   06. BACK BUTTON
========================================================= */

/*
 * Hide the back button in installed PWA mode.
 */

function updateBackButtonVisibility() {

  if (!backButton) {
    return;
  }

  backButton.hidden =
    isPWAInstalled();

}


/*
 * Back button navigation.
 *
 * Browser history is used when available.
 * Otherwise, return to the Telangana
 * village search homepage.
 */

if (backButton) {

  updateBackButtonVisibility();

  backButton.addEventListener(
    "click",
    () => {

      if (isPWAInstalled()) {
        return;
      }


      if (window.history.length > 1) {

        window.history.back();

      }

      else {

        window.location.assign(
          "https://telangana.vidhwaan.com/"
        );

      }

    }
  );

}


/* -----------------------------------------
   WATCH DISPLAY MODE CHANGES
----------------------------------------- */

const standaloneMedia =
  window.matchMedia(
    "(display-mode: standalone)"
  );


if (standaloneMedia.addEventListener) {

  standaloneMedia.addEventListener(
    "change",
    updateBackButtonVisibility
  );

}

else if (standaloneMedia.addListener) {

  standaloneMedia.addListener(
    updateBackButtonVisibility
  );

}


/* =========================================================
   07. INSTALL PROMPT
========================================================= */

window.addEventListener(
  "beforeinstallprompt",
  event => {

    event.preventDefault();

    deferredPrompt = event;


    if (
      installBtn &&
      !isPWAInstalled()
    ) {

      installBtn.classList.add(
        "showInstall"
      );

    }

  }
);


/* -----------------------------------------
   INSTALL BUTTON CLICK
----------------------------------------- */

if (installBtn) {

  installBtn.addEventListener(
    "click",
    async () => {

      if (!deferredPrompt) {
        return;
      }


      const promptEvent =
        deferredPrompt;

      deferredPrompt = null;


      try {

        await promptEvent.prompt();


        const result =
          await promptEvent.userChoice;


        if (
          result.outcome === "accepted"
        ) {

          installBtn.classList.remove(
            "showInstall"
          );

        }

      }

      catch (error) {

        console.error(
          "VIDHWAAN PWA installation failed:",
          error
        );

      }

    }
  );

}


/* -----------------------------------------
   APP INSTALLED EVENT
----------------------------------------- */

window.addEventListener(
  "appinstalled",
  () => {

    deferredPrompt = null;


    if (installBtn) {

      installBtn.classList.remove(
        "showInstall"
      );

    }


    updateBackButtonVisibility();


    console.info(
      "VIDHWAAN application installed successfully."
    );

  }
);


/* =========================================================
   08. IMAGE FALLBACK
========================================================= */

document.addEventListener(
  "error",
  event => {

    const image =
      event.target;


    if (
      !image ||
      image.tagName !== "IMG"
    ) {

      return;

    }


    /*
     * Video thumbnails use their own
     * fallback handling.
     */

    if (
      image.classList.contains("videoThumbnail")
    ) {

      if (!image.dataset.fallback) {

        image.dataset.fallback = "1";

        const videoCard =
          image.closest(".videoCard");

        const videoId =
          videoCard?.dataset.videoId;

        if (videoId) {

          image.src =
            "https://i.ytimg.com/vi/" +
            encodeURIComponent(videoId) +
            "/hqdefault.jpg";

        }

      }

      else {

        image.style.display = "none";

      }

      return;

    }


    /*
     * Prevent repeated fallback attempts.
     */

    if (image.dataset.fallback) {
      return;
    }


    image.dataset.fallback = "1";

    image.src =
      "/icons/icon-192.png";

  },
  true
);


/* =========================================================
   09. YOUTUBE VIDEO PLAYER
========================================================= */

document.addEventListener(
  "click",
  event => {

    const poster =
      event.target.closest(".videoPoster");


    if (!poster) {
      return;
    }


    const card =
      poster.closest(".videoCard");


    if (!card) {
      return;
    }


    const playerWrap =
      card.querySelector(".videoPlayerWrap");


    const videoSrc =
      card.dataset.videoSrc;


    if (
      !playerWrap ||
      !videoSrc
    ) {

      return;

    }


    /*
     * Prevent duplicate iframe creation.
     */

    if (
      playerWrap.querySelector("iframe")
    ) {

      return;

    }


    /*
     * Validate the stored embed URL.
     */

    let validatedVideoURL;

    try {

      validatedVideoURL =
        new URL(videoSrc);

      if (
        validatedVideoURL.hostname !==
        "www.youtube-nocookie.com" ||
        !validatedVideoURL.pathname.startsWith("/embed/")
      ) {

        return;

      }

    }

    catch {

      return;

    }


    /*
     * Create the iframe only after
     * the visitor clicks Play.
     */

    const iframe =
      document.createElement("iframe");


    iframe.className =
      "videoPlayer";


    iframe.src =
      validatedVideoURL.href;


    iframe.title =
      "VIDHWAAN YouTube Video";


    iframe.loading =
      "lazy";


    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";


    iframe.allowFullscreen =
      true;


    iframe.referrerPolicy =
      "strict-origin-when-cross-origin";


    playerWrap.replaceChildren(
      iframe
    );

  }
);


/* =========================================================
   10. GLOBAL NAVIGATION HANDLER
========================================================= */

document.addEventListener(
  "click",
  event => {

    const target =
      event.target;


    if (
      !target ||
      !target.closest
    ) {

      return;

    }


    /*
     * Ignore clicks inside video posters.
     */

    if (
      target.closest(".videoPoster")
    ) {

      return;

    }


    const element =
      target.closest(
        "[data-url],[data-phone]"
      );


    if (!element) {
      return;
    }


    /*
     * A nested button can be clicked
     * inside a clickable emergency card.
     */

    if (
      element.dataset.phone &&
      target.closest("button")
    ) {

      /* Continue to phone navigation. */

    }


    const {
      url,
      phone
    } = element.dataset;


    /* -------------------------------------
       OPEN WEBSITE / APPLICATION
    ------------------------------------- */

    if (url) {

      const validatedURL =
        utils.safeURL(url);

      if (!validatedURL) {

        console.warn(
          "Blocked invalid navigation URL:",
          url
        );

        return;

      }


      window.location.assign(
        validatedURL
      );

      return;

    }


    /* -------------------------------------
       CALL TELEPHONE NUMBER
    ------------------------------------- */

    if (phone) {

      const validatedPhone =
        utils.safePhone(phone);

      if (!validatedPhone) {

        console.warn(
          "Blocked invalid telephone number."
        );

        return;

      }


      window.location.href =
        "tel:" + validatedPhone;

    }

  }
);


/* =========================================================
   11. KEYBOARD ACCESSIBILITY
========================================================= */

document.addEventListener(
  "keydown",
  event => {

    if (
      event.key !== "Enter" &&
      event.key !== " "
    ) {

      return;

    }


    const element =
      event.target;


    if (!element || !element.matches) {
      return;
    }


    /*
     * Emergency contact cards.
     */

    if (
      element.matches(
        '.appCard[role="button"][data-phone]'
      )
    ) {

      event.preventDefault();

      const phone =
        utils.safePhone(
          element.dataset.phone
        );

      if (phone) {

        window.location.href =
          "tel:" + phone;

      }

      return;

    }


    /*
     * Notifications.
     */

    if (
      element.matches(
        '.notificationCard[role="link"][data-url]'
      )
    ) {

      event.preventDefault();

      const url =
        utils.safeURL(
          element.dataset.url
        );

      if (url) {

        window.location.assign(url);

      }

    }

  }
);


/* =========================================================
   12. INITIALIZE VIDHWAAN PLATFORM
========================================================= */

loadData();


/* =========================================================
   END OF VIDHWAAN APP.JS
========================================================= */
