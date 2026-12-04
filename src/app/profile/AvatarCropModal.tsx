"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  RiAddLine,
  RiLoader4Line,
  RiRestartLine,
  RiSubtractLine,
} from "react-icons/ri";
import Modal from "@/app/components/Modal";
import { compressAvatarImage } from "@/lib/image-compression";

type AvatarCropModalProps = {
  isOpen: boolean;
  file: File | null;
  isUploading: boolean;
  onClose: () => void;
  onConfirm: (croppedFile: File) => Promise<void>;
};

const VIEWPORT_SIZE = 260;

export default function AvatarCropModal({
  isOpen,
  file,
  isUploading,
  onClose,
  onConfirm,
}: AvatarCropModalProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    startMid: { x: number; y: number };
    startOffset: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    if (!file || !isOpen) {
      setImageUrl(null);
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      return;
    }

    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file, isOpen]);

  const clampOffset = useCallback(
    (x: number, y: number, z: number, nat: { w: number; h: number } | null) => {
      if (!nat) return { x: 0, y: 0 };
      const baseScale = VIEWPORT_SIZE / Math.min(nat.w, nat.h);
      const scale = baseScale * z;
      const dispW = nat.w * scale;
      const dispH = nat.h * scale;
      const maxX = Math.max(0, (dispW - VIEWPORT_SIZE) / 2);
      const maxY = Math.max(0, (dispH - VIEWPORT_SIZE) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    []
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom, naturalSize));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize || isBusy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragRef.current = {
        dragging: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: offset.x,
        origY: offset.y,
      };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      dragRef.current.dragging = false;
      const [p1, p2] = Array.from(pointersRef.current.values());
      const startDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      pinchRef.current = {
        startDist: Math.max(1, startDist),
        startZoom: zoom,
        startMid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
        startOffset: { ...offset },
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      const nextZoom = Math.max(
        1,
        Math.min(3, pinchRef.current.startZoom * (dist / pinchRef.current.startDist))
      );
      const dx = mid.x - pinchRef.current.startMid.x;
      const dy = mid.y - pinchRef.current.startMid.y;

      setZoom(nextZoom);
      setOffset(
        clampOffset(
          pinchRef.current.startOffset.x + dx,
          pinchRef.current.startOffset.y + dy,
          nextZoom,
          naturalSize
        )
      );
      return;
    }

    if (pointersRef.current.size === 1 && dragRef.current.dragging) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setOffset(
        clampOffset(
          dragRef.current.origX + dx,
          dragRef.current.origY + dy,
          zoom,
          naturalSize
        )
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      dragRef.current = {
        dragging: true,
        startX: remaining.x,
        startY: remaining.y,
        origX: offset.x,
        origY: offset.y,
      };
    } else {
      dragRef.current.dragging = false;
    }
  };

  const isBusy = isProcessing || isUploading;

  const handleSave = async () => {
    if (!file || !naturalSize || isBusy) return;
    setIsProcessing(true);
    try {
      const baseScale = VIEWPORT_SIZE / Math.min(naturalSize.w, naturalSize.h);
      const scale = baseScale * zoom;
      const dispW = naturalSize.w * scale;
      const dispH = naturalSize.h * scale;
      const imgLeft = VIEWPORT_SIZE / 2 + offset.x - dispW / 2;
      const imgTop = VIEWPORT_SIZE / 2 + offset.y - dispH / 2;

      const crop = {
        x: (-imgLeft) / scale,
        y: (-imgTop) / scale,
        size: VIEWPORT_SIZE / scale,
      };

      const result = await compressAvatarImage(file, {
        maxDimension: 384,
        quality: 0.82,
        mimeType: "image/webp",
        crop,
      });

      await onConfirm(result.file);
    } finally {
      setIsProcessing(false);
    }
  };

  const baseScale = naturalSize ? VIEWPORT_SIZE / Math.min(naturalSize.w, naturalSize.h) : 1;
  const displayScale = baseScale * zoom;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isBusy) onClose();
      }}
      maxWidth="sm"
      variant="auto"
      headerClassName="px-5 py-4 border-b border-border-subtle"
      bodyClassName="p-0 overflow-hidden"
      title="Crop Profile Photo"
      description="Drag to reposition and zoom to frame your photo."
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Interactive Circular Crop Viewport */}
        <div className="flex flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
            className="relative overflow-hidden rounded-full bg-surface-subtle select-none touch-none cursor-grab active:cursor-grabbing ring-1 ring-border-default"
          >
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                }}
                style={
                  naturalSize
                    ? {
                        width: naturalSize.w * displayScale,
                        height: naturalSize.h * displayScale,
                        maxWidth: "none",
                        maxHeight: "none",
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      }
                    : { opacity: 0 }
                }
              />
            )}
          </div>
        </div>

        {/* Minimal Zoom Control */}
        <div
          style={{ width: VIEWPORT_SIZE }}
          className="mx-auto flex items-center gap-2.5"
        >
          <button
            type="button"
            disabled={isBusy || zoom <= 1}
            onClick={() => handleZoomChange(zoom - 0.2)}
            className="grid h-6 w-6 shrink-0 place-items-center rounded text-text-muted transition hover:text-text-primary disabled:opacity-35 cursor-pointer"
            aria-label="Zoom out"
          >
            <RiSubtractLine size={13} />
          </button>

          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            disabled={isBusy}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            style={{
              background: `linear-gradient(to right, var(--color-brand, #2563eb) ${((zoom - 1) / 2) * 100}%, var(--color-border-strong, #d4d4d8) ${((zoom - 1) / 2) * 100}%)`,
            }}
            className="h-1 w-full appearance-none rounded-full cursor-pointer [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-white [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-brand"
          />

          <button
            type="button"
            disabled={isBusy || zoom >= 3}
            onClick={() => handleZoomChange(zoom + 0.2)}
            className="grid h-6 w-6 shrink-0 place-items-center rounded text-text-muted transition hover:text-text-primary disabled:opacity-35 cursor-pointer"
            aria-label="Zoom in"
          >
            <RiAddLine size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 border-t border-border-default bg-surface-card px-5 py-3 sm:px-6">
        <div>
          {(zoom > 1 || offset.x !== 0 || offset.y !== 0) && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-control px-2.5 text-xs font-medium text-text-muted transition hover:bg-surface-subtle hover:text-text-primary disabled:opacity-40"
            >
              <RiRestartLine size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="h-8.5 cursor-pointer rounded-control bg-surface-subtle px-4 text-xs font-semibold text-text-primary transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy || !naturalSize}
            onClick={handleSave}
            className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-text-inverse shadow-subtle transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <RiLoader4Line size={13} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Photo</span>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
