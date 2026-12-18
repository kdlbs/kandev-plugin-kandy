import { PHOTO_EXPORT } from "./model.js";

export function renderPhotoPng(svgNode, suppliedEnv) {
  return new Promise(function (resolve, reject) {
    if (!svgNode) {
      reject(new Error("Photo portrait is not ready."));
      return;
    }
    var env = suppliedEnv || {};
    var root = typeof window !== "undefined" ? window : {};
    var doc = env.document || (typeof document !== "undefined" ? document : null);
    var URLAPI = env.URL || root.URL;
    var BlobCtor = env.Blob || root.Blob;
    var ImageCtor = env.Image || root.Image;
    var Serializer = env.XMLSerializer || root.XMLSerializer;
    if (!doc || !URLAPI || !BlobCtor || !ImageCtor || !Serializer) {
      reject(new Error("PNG rendering is not available in this browser."));
      return;
    }

    var svgURL = null;
    try {
      var source = new Serializer().serializeToString(svgNode);
      if (source.indexOf("xmlns=") < 0) {
        source = source.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      var svgBlob = new BlobCtor([source], { type: "image/svg+xml;charset=utf-8" });
      svgURL = URLAPI.createObjectURL(svgBlob);
      var image = new ImageCtor();
      image.decoding = "async";
      image.onerror = function () {
        if (svgURL) URLAPI.revokeObjectURL(svgURL);
        svgURL = null;
        reject(new Error("Photo portrait could not be rendered."));
      };
      image.onload = function () {
        if (svgURL) URLAPI.revokeObjectURL(svgURL);
        svgURL = null;
        try {
          var canvas = doc.createElement("canvas");
          canvas.width = PHOTO_EXPORT.width;
          canvas.height = PHOTO_EXPORT.height;
          var context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas is unavailable.");
          context.drawImage(image, 0, 0, PHOTO_EXPORT.width, PHOTO_EXPORT.height);
          canvas.toBlob(function (pngBlob) {
            if (!pngBlob) {
              reject(new Error("PNG encoding failed."));
              return;
            }
            resolve(pngBlob);
          }, PHOTO_EXPORT.mimeType);
        } catch (error) {
          reject(error);
        }
      };
      image.src = svgURL;
    } catch (error) {
      if (svgURL) URLAPI.revokeObjectURL(svgURL);
      reject(error);
    }
  });
}

export function copyPhotoBlob(pngBlob, suppliedEnv) {
  var env = suppliedEnv || {};
  var root = typeof window !== "undefined" ? window : {};
  var ClipboardItemCtor = env.ClipboardItem || root.ClipboardItem;
  var clipboard = env.clipboard || (root.navigator && root.navigator.clipboard);
  if (!ClipboardItemCtor || !clipboard || typeof clipboard.write !== "function") {
    var unsupported = new Error("Image copying is not available in this browser.");
    unsupported.name = "NotSupportedError";
    return Promise.reject(unsupported);
  }
  if (!pngBlob || pngBlob.type !== PHOTO_EXPORT.mimeType) {
    var invalid = new Error("A rendered PNG is required.");
    invalid.name = "NotSupportedError";
    return Promise.reject(invalid);
  }
  if (
    typeof ClipboardItemCtor.supports === "function" &&
    !ClipboardItemCtor.supports(PHOTO_EXPORT.mimeType)
  ) {
    var unsupportedType = new Error("This browser cannot copy PNG images.");
    unsupportedType.name = "NotSupportedError";
    return Promise.reject(unsupportedType);
  }

  var content = {};
  content[PHOTO_EXPORT.mimeType] = pngBlob;
  try {
    return Promise.resolve(clipboard.write([new ClipboardItemCtor(content)]));
  } catch (error) {
    return Promise.reject(error);
  }
}

function notSupportedPhotoCopy(message) {
  var error = new Error(message);
  error.name = "NotSupportedError";
  return error;
}

export function disposePreparedPhoto(prepared, suppliedEnv) {
  if (!prepared || prepared.disposed) return;
  prepared.disposed = true;
  var env = suppliedEnv || {};
  var root = typeof window !== "undefined" ? window : {};
  var doc = env.document || (typeof document !== "undefined" ? document : null);
  var URLAPI = env.URL || root.URL;
  if (prepared.frame) {
    prepared.frame.onload = null;
    prepared.frame.onerror = null;
    var parent = prepared.frame.parentNode || (doc && doc.body);
    if (parent && typeof parent.removeChild === "function") {
      try {
        parent.removeChild(prepared.frame);
      } catch (error) {
        /* already removed */
      }
    }
  }
  if (prepared.url && URLAPI && typeof URLAPI.revokeObjectURL === "function") {
    URLAPI.revokeObjectURL(prepared.url);
  }
}

export function preparePhotoCopy(pngBlob, suppliedEnv) {
  var env = suppliedEnv || {};
  var root = typeof window !== "undefined" ? window : {};
  var secure =
    Object.prototype.hasOwnProperty.call(env, "isSecureContext") === true
      ? env.isSecureContext
      : root.isSecureContext;
  var ClipboardItemCtor = env.ClipboardItem || root.ClipboardItem;
  var clipboard = env.clipboard || (root.navigator && root.navigator.clipboard);
  if (
    secure !== false &&
    ClipboardItemCtor &&
    clipboard &&
    typeof clipboard.write === "function"
  ) {
    return Promise.resolve({ method: "clipboard", pngBlob: pngBlob, disposed: false });
  }

  var doc = env.document || (typeof document !== "undefined" ? document : null);
  var URLAPI = env.URL || root.URL;
  if (
    !pngBlob ||
    pngBlob.type !== PHOTO_EXPORT.mimeType ||
    !doc ||
    !doc.body ||
    typeof doc.createElement !== "function" ||
    !URLAPI ||
    typeof URLAPI.createObjectURL !== "function"
  ) {
    return Promise.reject(notSupportedPhotoCopy("Image copying is not available on this page."));
  }

  return new Promise(function (resolve, reject) {
    var prepared = {
      method: "image-document",
      pngBlob: pngBlob,
      frame: null,
      url: null,
      disposed: false,
    };
    try {
      var frame = doc.createElement("iframe");
      prepared.frame = frame;
      prepared.url = URLAPI.createObjectURL(pngBlob);
      frame.setAttribute("aria-hidden", "true");
      frame.setAttribute("tabindex", "-1");
      frame.style.position = "fixed";
      frame.style.left = "-10000px";
      frame.style.top = "0";
      frame.style.width = "1px";
      frame.style.height = "1px";
      frame.style.border = "0";
      frame.style.opacity = "0";
      frame.style.pointerEvents = "none";
      frame.onload = function () {
        if (
          !frame.contentDocument ||
          frame.contentDocument.contentType !== PHOTO_EXPORT.mimeType
        ) {
          disposePreparedPhoto(prepared, env);
          reject(notSupportedPhotoCopy("The PNG copy surface could not be prepared."));
          return;
        }
        resolve(prepared);
      };
      frame.onerror = function () {
        disposePreparedPhoto(prepared, env);
        reject(notSupportedPhotoCopy("The PNG copy surface could not be prepared."));
      };
      frame.src = prepared.url;
      doc.body.appendChild(frame);
    } catch (error) {
      disposePreparedPhoto(prepared, env);
      reject(error);
    }
  });
}

export function copyPreparedPhoto(prepared, suppliedEnv) {
  if (!prepared || prepared.disposed) {
    return Promise.reject(notSupportedPhotoCopy("The prepared image is no longer available."));
  }
  if (prepared.method === "clipboard") {
    return copyPhotoBlob(prepared.pngBlob, suppliedEnv);
  }
  if (
    prepared.method !== "image-document" ||
    !prepared.frame ||
    !prepared.frame.contentWindow ||
    !prepared.frame.contentDocument ||
    prepared.frame.contentDocument.contentType !== PHOTO_EXPORT.mimeType ||
    typeof prepared.frame.contentDocument.execCommand !== "function"
  ) {
    return Promise.reject(notSupportedPhotoCopy("Image copying is not available in this browser."));
  }

  var env = suppliedEnv || {};
  var doc = env.document || (typeof document !== "undefined" ? document : null);
  var activeElement = doc && doc.activeElement;
  try {
    prepared.frame.contentWindow.focus();
    if (!prepared.frame.contentDocument.execCommand("copy")) {
      throw notSupportedPhotoCopy("The browser refused to copy the image.");
    }
  } catch (error) {
    return Promise.reject(error);
  } finally {
    if (activeElement && typeof activeElement.focus === "function") {
      try {
        activeElement.focus({ preventScroll: true });
      } catch (error) {
        activeElement.focus();
      }
    }
  }
  return Promise.resolve();
}

export function photoCopyFailureStatus(error) {
  if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
    return "blocked";
  }
  if (error && error.name === "NotSupportedError") return "unsupported";
  return "error";
}
