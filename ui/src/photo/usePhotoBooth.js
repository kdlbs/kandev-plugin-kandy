import { EGG_PLACEHOLDER } from "../creature/egg.js";
import {
  copyPreparedPhoto, disposePreparedPhoto, photoCopyFailureStatus, preparePhotoCopy, renderPhotoPng,
} from "./clipboard.js";
import { currentPhotoTheme, photoModelFor } from "./model.js";

export function usePhotoBooth(React, mountedRef, data, timeOfDay) {
  const [photoOpen, setPhotoOpen] = React.useState(false);
  const [photoTheme, setPhotoTheme] = React.useState(function () {
    return currentPhotoTheme();
  });
  const [photoStatus, setPhotoStatus] = React.useState("idle");
  var photoSvgRef = React.useRef(null);
  var photoCopyRef = React.useRef(null);
  var photoPanelRef = React.useRef(null);
  var photoEntryRef = React.useRef(null);
  var returnToPhotoEntryRef = React.useRef(false);
  function clearPreparedPhoto() {
    if (photoCopyRef.current) disposePreparedPhoto(photoCopyRef.current);
    photoCopyRef.current = null;
  }

  function openPhotoBooth() {
    returnToPhotoEntryRef.current = true;
    clearPreparedPhoto();
    setPhotoTheme(currentPhotoTheme());
    setPhotoStatus("preparing");
    setPhotoOpen(true);
  }

  function showKandyCard() {
    clearPreparedPhoto();
    setPhotoStatus("idle");
    setPhotoOpen(false);
  }

  function copyPhoto() {
    if (
      !photoCopyRef.current ||
      photoStatus === "preparing" ||
      photoStatus === "copying" ||
      photoStatus === "render-error"
    ) {
      return;
    }
    setPhotoStatus("copying");
    copyPreparedPhoto(photoCopyRef.current)
      .then(function () {
        if (mountedRef.current) setPhotoStatus("copied");
      })
      .catch(function (error) {
        if (mountedRef.current) setPhotoStatus(photoCopyFailureStatus(error));
      });
  }

  React.useEffect(
    function () {
      if (photoOpen) {
        if (photoPanelRef.current && photoPanelRef.current.focus) photoPanelRef.current.focus();
        return;
      }
      if (returnToPhotoEntryRef.current) {
        returnToPhotoEntryRef.current = false;
        if (photoEntryRef.current && photoEntryRef.current.focus) photoEntryRef.current.focus();
      }
    },
    [photoOpen],
  );

  var photoModel = photoModelFor(data || EGG_PLACEHOLDER, timeOfDay);
  var photoRenderKey = JSON.stringify([
    photoTheme,
    photoModel.stageName,
    photoModel.level,
    photoModel.mood,
    photoModel.temperamentBand,
    photoModel.scarred,
    photoModel.habitat,
    photoModel.dayPhase,
    photoModel.sleepState,
    photoModel.family,
    photoModel.archetype,
    photoModel.biome,
    photoModel.lineageSeed,
  ]);

  React.useEffect(
    function () {
      if (!photoOpen) return;
      var active = true;
      var preparedCopy = null;
      clearPreparedPhoto();
      setPhotoStatus("preparing");
      renderPhotoPng(photoSvgRef.current)
        .then(function (pngBlob) {
          if (!active || !mountedRef.current) return null;
          return preparePhotoCopy(pngBlob);
        })
        .then(function (prepared) {
          if (!prepared) return;
          preparedCopy = prepared;
          if (!active || !mountedRef.current) {
            disposePreparedPhoto(prepared);
            return;
          }
          photoCopyRef.current = prepared;
          setPhotoStatus("ready");
        })
        .catch(function () {
          if (!active || !mountedRef.current) return;
          setPhotoStatus("render-error");
        });
      return function () {
        active = false;
        if (preparedCopy) {
          if (photoCopyRef.current === preparedCopy) photoCopyRef.current = null;
          disposePreparedPhoto(preparedCopy);
        }
      };
    },
    [photoOpen, photoRenderKey],
  );

  function resetPhoto() {
    returnToPhotoEntryRef.current = false;
    showKandyCard();
  }

  return {
    photoOpen, photoTheme, photoModel, photoStatus, photoSvgRef, photoPanelRef,
    photoEntryRef, showKandyCard, copyPhoto, openPhotoBooth, resetPhoto,
  };
}
