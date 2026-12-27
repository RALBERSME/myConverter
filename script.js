const imageUpload = document.getElementById("imageUpload");

if (imageUpload) {
  const dropZone = document.getElementById("dropZone");
  const originalPreview = document.getElementById("originalPreview");
  const origPlaceholder = document.getElementById("origPlaceholder");
  const sketchCanvas = document.getElementById("sketchCanvas");
  const sketchPlaceholder = document.getElementById("sketchPlaceholder");

  const styleSelect = document.getElementById("styleSelect");
  const gridSelect = document.getElementById("gridSelect");
  const viewModeBtn = document.getElementById("viewModeBtn");
  const blurSlider = document.getElementById("blurSlider");
  const blurValue = document.getElementById("blurValue");
  const contrastSlider = document.getElementById("contrastSlider");
  const contrastValue = document.getElementById("contrastValue");
  const brightnessSlider = document.getElementById("brightnessSlider");
  const brightnessValue = document.getElementById("brightnessValue");
  const paperSlider = document.getElementById("paperSlider");
  const paperValue = document.getElementById("paperValue");
  const resetBtn = document.getElementById("resetBtn");
  const downloadBtn = document.getElementById("downloadBtn");

  const sideBySideView = document.getElementById("sideBySideView");
  const compareView = document.getElementById("compareView");
  const compareContainer = document.getElementById("compareContainer");
  const compareOriginalImg = document.getElementById("compareOriginalImg");
  const compareOverlay = document.getElementById("compareOverlay");
  const compareSketchCanvas = document.getElementById("compareSketchCanvas");
  const compareDivider = document.getElementById("compareDivider");
  const compareRange = document.getElementById("compareRange");

  const openWebcamBtn = document.getElementById("openWebcamBtn");
  const webcamModal = document.getElementById("webcamModal");
  const webcamVideo = document.getElementById("webcamVideo");
  const webcamError = document.getElementById("webcamError");
  const captureBtn = document.getElementById("captureBtn");
  const closeWebcamBtn = document.getElementById("closeWebcamBtn");

  const ctx = sketchCanvas.getContext("2d", { willReadFrequently: true });
  const compareCtx = compareSketchCanvas.getContext("2d");

  let loadedImage = null;
  let paperPatternCanvas = null;
  let isCompareMode = false;
  let webcamStream = null;

  function createPaperTexture() {
    const size = 160;
    const pCanvas = document.createElement("canvas");
    pCanvas.width = size;
    pCanvas.height = size;
    const pCtx = pCanvas.getContext("2d");
    const imgData = pCtx.createImageData(size, size);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const grain = 215 + Math.random() * 40;
      data[i] = grain;
      data[i + 1] = grain - 2;
      data[i + 2] = grain - 6;
      data[i + 3] = 255;
    }
    pCtx.putImageData(imgData, 0, 0);
    return pCanvas;
  }

  paperPatternCanvas = createPaperTexture();

  function loadImageFromSrc(src) {
    const img = new Image();
    img.onload = () => {
      loadedImage = img;

      originalPreview.src = img.src;
      originalPreview.hidden = false;
      origPlaceholder.hidden = true;

      compareOriginalImg.src = img.src;

      styleSelect.disabled = false;
      gridSelect.disabled = false;
      viewModeBtn.disabled = false;
      blurSlider.disabled = false;
      contrastSlider.disabled = false;
      brightnessSlider.disabled = false;
      paperSlider.disabled = false;
      resetBtn.disabled = false;
      downloadBtn.disabled = false;

      sketchCanvas.hidden = false;
      sketchPlaceholder.hidden = true;

      renderDrawing();
    };
    img.src = src;
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      loadImageFromSrc(event.target.result);
    };
    reader.readAsDataURL(file);
  }

  imageUpload.addEventListener("change", (e) => {
    handleImageFile(e.target.files[0]);
  });

  dropZone.addEventListener("click", () => {
    imageUpload.click();
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove("drag-over");
    });
  });

  dropZone.addEventListener("drop", (e) => {
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleImageFile(files[0]);
    }
  });

  openWebcamBtn.addEventListener("click", async () => {
    webcamError.hidden = true;
    webcamModal.hidden = false;
    captureBtn.disabled = true;

    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      webcamVideo.srcObject = webcamStream;
      captureBtn.disabled = false;
    } catch (err) {
      webcamError.textContent =
        "Kamera-Zugriff nicht möglich. Bitte Berechtigung im Browser erlauben oder HTTPS/localhost nutzen.";
      webcamError.hidden = false;
    }
  });

  function stopWebcam() {
    if (webcamStream) {
      webcamStream.getTracks().forEach((track) => track.stop());
      webcamStream = null;
    }
    webcamVideo.srcObject = null;
    webcamModal.hidden = true;
  }

  closeWebcamBtn.addEventListener("click", stopWebcam);

  captureBtn.addEventListener("click", () => {
    if (!webcamStream) return;
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = webcamVideo.videoWidth;
    tempCanvas.height = webcamVideo.videoHeight;
    const tCtx = tempCanvas.getContext("2d");
    tCtx.drawImage(webcamVideo, 0, 0);

    const dataUrl = tempCanvas.toDataURL("image/png");
    stopWebcam();
    loadImageFromSrc(dataUrl);
  });

  viewModeBtn.addEventListener("click", () => {
    isCompareMode = !isCompareMode;
    if (isCompareMode) {
      sideBySideView.hidden = true;
      compareView.hidden = false;
      viewModeBtn.textContent = "Ansicht: Vergleichs-Slider";
      syncCompareCanvas();
      setComparePosition(parseInt(compareRange.value, 10));
    } else {
      sideBySideView.hidden = false;
      compareView.hidden = true;
      viewModeBtn.textContent = "Ansicht: Nebeneinander";
    }
  });

  function setComparePosition(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    compareOverlay.style.width = clamped + "%";
    compareDivider.style.left = clamped + "%";
    compareRange.value = clamped;
  }

  compareRange.addEventListener("input", () => {
    setComparePosition(parseInt(compareRange.value, 10));
  });

  let isDraggingCompare = false;

  function updateCompareFromPointer(clientX) {
    const rect = compareContainer.getBoundingClientRect();
    if (rect.width === 0) return;
    const offsetX = clientX - rect.left;
    const percent = (offsetX / rect.width) * 100;
    setComparePosition(percent);
  }

  compareContainer.addEventListener("pointerdown", (e) => {
    isDraggingCompare = true;
    updateCompareFromPointer(e.clientX);
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDraggingCompare) return;
    updateCompareFromPointer(e.clientX);
  });

  window.addEventListener("pointerup", () => {
    isDraggingCompare = false;
  });

  function syncCompareCanvas() {
    if (!loadedImage) return;
    compareSketchCanvas.width = sketchCanvas.width;
    compareSketchCanvas.height = sketchCanvas.height;
    compareCtx.clearRect(
      0,
      0,
      compareSketchCanvas.width,
      compareSketchCanvas.height,
    );
    compareCtx.drawImage(sketchCanvas, 0, 0);
  }

  styleSelect.addEventListener("change", () => {
    const style = styleSelect.value;
    if (style === "ink") {
      blurSlider.value = 8;
      contrastSlider.value = 180;
      brightnessSlider.value = 105;
    } else if (style === "charcoal") {
      blurSlider.value = 28;
      contrastSlider.value = 145;
      brightnessSlider.value = 90;
    } else if (style === "colored") {
      blurSlider.value = 16;
      contrastSlider.value = 115;
      brightnessSlider.value = 102;
    } else {
      blurSlider.value = 15;
      contrastSlider.value = 100;
      brightnessSlider.value = 100;
    }
    updateLabels();
    if (loadedImage) renderDrawing();
  });

  gridSelect.addEventListener("change", () => {
    if (loadedImage) renderDrawing();
  });
  [blurSlider, contrastSlider, brightnessSlider, paperSlider].forEach(
    (slider) => {
      slider.addEventListener("input", () => {
        updateLabels();
        if (loadedImage) renderDrawing();
      });
    },
  );
  function updateLabels() {
    blurValue.textContent = blurSlider.value;
    contrastValue.textContent = contrastSlider.value;
    brightnessValue.textContent = brightnessSlider.value;
    paperValue.textContent = paperSlider.value;
  }
  resetBtn.addEventListener("click", () => {
    styleSelect.value = "pencil";
    gridSelect.value = "0";
    blurSlider.value = 15;
    contrastSlider.value = 100;
    brightnessSlider.value = 100;
    paperSlider.value = 20;
    updateLabels();
    if (loadedImage) renderDrawing();
  });

  function drawArtistGrid(targetCtx, width, height, divisions) {
    if (divisions <= 0) return;
    targetCtx.save();
    targetCtx.strokeStyle = "rgba(37, 99, 235, 0.45)";
    targetCtx.lineWidth = Math.max(1, Math.round(width / 600));
    targetCtx.setLineDash([6, 4]);
    const stepX = width / divisions;
    const stepY = height / divisions;
    for (let i = 1; i < divisions; i++) {
      targetCtx.beginPath();
      targetCtx.moveTo(stepX * i, 0);
      targetCtx.lineTo(stepX * i, height);
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.moveTo(0, stepY * i);
      targetCtx.lineTo(width, stepY * i);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function renderDrawing() {
    const width = loadedImage.width;
    const height = loadedImage.height;
    const style = styleSelect.value;
    const gridDivisions = parseInt(gridSelect.value, 10);
    const blurRadius = parseInt(blurSlider.value, 10);
    const contrast = parseInt(contrastSlider.value, 10);
    const brightness = parseInt(brightnessSlider.value, 10);
    const paperStrength = parseInt(paperSlider.value, 10) / 100;
    sketchCanvas.width = width;
    sketchCanvas.height = height;

    const baseCanvas = document.createElement("canvas");
    baseCanvas.width = width;
    baseCanvas.height = height;
    const baseCtx = baseCanvas.getContext("2d");
    baseCtx.filter =
      "grayscale(100%) contrast(" +
      contrast +
      "%) brightness(" +
      brightness +
      "%)";
    baseCtx.drawImage(loadedImage, 0, 0, width, height);

    const blurCanvas = document.createElement("canvas");
    blurCanvas.width = width;
    blurCanvas.height = height;
    const blurCtx = blurCanvas.getContext("2d");
    blurCtx.filter = "grayscale(100%) invert(100%) blur(" + blurRadius + "px)";
    blurCtx.drawImage(loadedImage, 0, 0, width, height);

    const sketchLayer = document.createElement("canvas");
    sketchLayer.width = width;
    sketchLayer.height = height;
    const sCtx = sketchLayer.getContext("2d", { willReadFrequently: true });
    sCtx.drawImage(baseCanvas, 0, 0);
    sCtx.globalCompositeOperation = "color-dodge";
    sCtx.drawImage(blurCanvas, 0, 0);
    sCtx.globalCompositeOperation = "source-over";

    if (style === "ink") {
      const imgData = sCtx.getImageData(0, 0, width, height);
      const data = imgData.data;
      const threshold = 215;
      for (let i = 0; i < data.length; i += 4) {
        const lum = data[i];
        const val = lum < threshold ? 20 : 255;
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
      }
      sCtx.putImageData(imgData, 0, 0);
    } else if (style === "charcoal") {
      const shadeCanvas = document.createElement("canvas");
      shadeCanvas.width = width;
      shadeCanvas.height = height;
      const shCtx = shadeCanvas.getContext("2d");
      shCtx.filter = "grayscale(100%) contrast(150%) brightness(85%) blur(3px)";
      shCtx.drawImage(loadedImage, 0, 0, width, height);
      sCtx.globalCompositeOperation = "multiply";
      sCtx.globalAlpha = 0.55;
      sCtx.drawImage(shadeCanvas, 0, 0);
      sCtx.globalAlpha = 1.0;
      sCtx.globalCompositeOperation = "source-over";
    } else if (style === "colored") {
      const colorCanvas = document.createElement("canvas");
      colorCanvas.width = width;
      colorCanvas.height = height;
      const cCtx = colorCanvas.getContext("2d");
      cCtx.filter =
        "saturate(175%) contrast(" +
        contrast +
        "%) brightness(" +
        brightness +
        "%)";
      cCtx.drawImage(loadedImage, 0, 0, width, height);
      sCtx.globalCompositeOperation = "color";
      sCtx.globalAlpha = 0.85;
      sCtx.drawImage(colorCanvas, 0, 0);
      sCtx.globalAlpha = 1.0;
      sCtx.globalCompositeOperation = "source-over";
    }

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sketchLayer, 0, 0);

    if (paperStrength > 0) {
      const pattern = ctx.createPattern(paperPatternCanvas, "repeat");
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = paperStrength * 1.8;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    drawArtistGrid(ctx, width, height, gridDivisions);

    syncCompareCanvas();
  }

  downloadBtn.addEventListener("click", () => {
    const styleName = styleSelect.options[styleSelect.selectedIndex].value;
    const link = document.createElement("a");
    link.download = "zeichnung-" + styleName + ".png";
    link.href = sketchCanvas.toDataURL("image/png");
    link.click();
  });
}
