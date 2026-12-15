import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Box } from 'lucide-react';
import '@google/model-viewer';
import { getErrorMessage, trackViewOnce } from '../utils/api';

// Markerless AR: WebXR (Android Chrome), Scene Viewer (Android), Quick Look (iOS)
const ARViewPage = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const viewerRef = useRef(null);
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState('Loading 3D model…');
  const [error, setError] = useState('');

  useEffect(() => {
    axios
      .get(`/api/menu/item/${itemId}`)
      .then((res) => {
        if (!res.data.data.modelFile) throw new Error('No 3D model for this dish.');
        setItem(res.data.data);
        trackViewOnce(`/api/menu/item/${itemId}/view`);
      })
      .catch((err) => setError(err.response ? getErrorMessage(err) : err.message));
  }, [itemId]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const onLoad = () =>
      setStatus(
        viewer.canActivateAR
          ? 'Tap "View on your table", then point at a flat surface.'
          : 'AR not supported here. Drag to rotate, pinch to zoom.'
      );
    const onError = () => setError('Error loading 3D model. Please try again.');
    const onArStatus = (e) => {
      if (e.detail.status === 'failed') setStatus('Could not find a surface. Move your phone slowly over the table.');
    };

    viewer.addEventListener('load', onLoad);
    viewer.addEventListener('error', onError);
    viewer.addEventListener('ar-status', onArStatus);
    return () => {
      viewer.removeEventListener('load', onLoad);
      viewer.removeEventListener('error', onError);
      viewer.removeEventListener('ar-status', onArStatus);
    };
  }, [item]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-neutral-100">
      {item && (
        <model-viewer
          ref={viewerRef}
          src={item.modelFile}
          alt={item.name}
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement="floor"
          ar-scale="auto"
          camera-controls
          touch-action="pan-y"
          shadow-intensity="1"
          auto-rotate
          style={{ width: '100%', height: '100%' }}
        >
          <button
            slot="ar-button"
            className="absolute bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-white shadow-lg"
          >
            <Box size={18} /> View on your table
          </button>
        </model-viewer>
      )}

      <button
        onClick={() => navigate(-1)}
        title="Back to menu"
        className="absolute top-5 left-5 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white"
      >
        <ArrowLeft size={20} />
      </button>

      {item && <h1 className="absolute top-7 left-20 text-lg font-bold">{item.name}</h1>}

      <div
        className={`absolute bottom-5 left-1/2 max-w-[90%] -translate-x-1/2 rounded-lg px-5 py-2 text-center text-sm text-white ${
          error ? 'bg-red-600/90' : 'bg-black/70'
        }`}
      >
        {error || status}
      </div>
    </div>
  );
};

export default ARViewPage;
