// facemesh.js — MediaPipe FaceLandmarker integration

let faceMeshReady = false;
let faceLandmarker = null;
let faceData = {
  mouthCenter: { x: 0, y: 0 },
  mouthOpenRatio: 0,
  detected: false,
  landmarks: null
};

async function initFaceMesh() {
  try {
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/vision_bundle.mjs');
    const { FaceLandmarker, FilesetResolver } = vision;

    const filesetResolver = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm'
    );

    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false
    });

    faceMeshReady = true;
    console.log('[FaceMesh] Initialized');
  } catch (e) {
    console.error('[FaceMesh] Init failed:', e);
    // Try CPU fallback
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/vision_bundle.mjs');
      const { FaceLandmarker, FilesetResolver } = vision;

      const filesetResolver = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm'
      );

      faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'CPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1
      });

      faceMeshReady = true;
      console.log('[FaceMesh] Initialized (CPU fallback)');
    } catch (e2) {
      console.error('[FaceMesh] CPU fallback also failed:', e2);
    }
  }
}

let lastVideoTime = -1;

function updateFaceMesh(video) {
  if (!faceMeshReady || !faceLandmarker || !video) {
    faceData.detected = false;
    return;
  }

  if (video.readyState < 2) return;

  let now = performance.now();
  if (video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;

  try {
    const result = faceLandmarker.detectForVideo(video, now);

    if (result.faceLandmarks && result.faceLandmarks.length > 0) {
      let lm = result.faceLandmarks[0];
      faceData.landmarks = lm;
      faceData.detected = true;

      // Lip landmarks for mouth detection
      // Upper lip top: 13, Lower lip bottom: 14
      // Left mouth corner: 61, Right mouth corner: 291
      // Additional: inner upper 13, inner lower 14, outer 78, 308

      let upperLip = lm[13];  // upper inner lip
      let lowerLip = lm[14];  // lower inner lip
      let leftCorner = lm[61];
      let rightCorner = lm[291];

      // Additional points for better center
      let p78 = lm[78];
      let p308 = lm[308];

      // mouth center in normalized coords (0..1), mirrored for webcam
      let cx = (upperLip.x + lowerLip.x + p78.x + p308.x) / 4;
      let cy = (upperLip.y + lowerLip.y + p78.y + p308.y) / 4;

      // Mirror x (webcam is mirrored)
      faceData.mouthCenter.x = (1 - cx) * width;
      faceData.mouthCenter.y = cy * height;

      // mouth open ratio
      let lipDist = Math.sqrt(
        Math.pow((upperLip.x - lowerLip.x) * width, 2) +
        Math.pow((upperLip.y - lowerLip.y) * height, 2)
      );
      let mouthWidth = Math.sqrt(
        Math.pow((leftCorner.x - rightCorner.x) * width, 2) +
        Math.pow((leftCorner.y - rightCorner.y) * height, 2)
      );

      faceData.mouthOpenRatio = mouthWidth > 0 ? lipDist / mouthWidth : 0;
    } else {
      faceData.detected = false;
    }
  } catch (e) {
    // detection frame error, skip
  }
}

async function startCamera() {
  const video = document.getElementById('webcam');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }
    });
    video.srcObject = stream;
    await video.play();
    console.log('[Camera] Started');
    return video;
  } catch (e) {
    console.error('[Camera] Failed:', e);
    return null;
  }
}
