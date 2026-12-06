"use client";
import {
  selectIsPeerVideoEnabled,
  selectIsPeerAudioEnabled,
  useHMSStore,
  useVideo,
} from "@100mslive/react-sdk";
import Avatar from "./avatar";
import { MicOff, Video, VideoOff } from "lucide-react";
import { useRef, useEffect } from "react";
import Image from "next/image";

interface PeerProps {
  peer: {
    videoTrack?: string | undefined;
    isLocal: boolean;
    name: string;
    id: string;
    userImage?: string;
  };
}

export default function Peer({ peer }: PeerProps) {
  const isVideoOn = useHMSStore(selectIsPeerVideoEnabled(peer.id));
  const isAudioOn = useHMSStore(selectIsPeerAudioEnabled(peer.id));
  const videoRef = useRef<HTMLVideoElement>(null);
  const isMounted = useRef(true);

  const { videoRef: hmsVideoRef } = useVideo({
    trackId: peer.videoTrack,
  });

  useEffect(() => {
    isMounted.current = true;
    const videoElement = videoRef.current;
    return () => {
      isMounted.current = false;
      if (videoElement) {
        videoElement.pause();
        videoElement.srcObject = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!videoRef.current || !hmsVideoRef) return;
    hmsVideoRef(videoRef.current);
  }, [hmsVideoRef, peer.videoTrack]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideoOn || !peer.videoTrack) return;

    const tryPlay = () => {
      if (!isMounted.current || !video.paused) return;
      video.play().catch((err: Error) => {
        if (err.name !== "AbortError") console.error("Error playing video:", err);
      });
    };

    video.addEventListener("loadedmetadata", tryPlay);
    tryPlay();
    return () => video.removeEventListener("loadedmetadata", tryPlay);
  }, [isVideoOn, peer.videoTrack]);

  const showAvatar = !isVideoOn || !peer.videoTrack;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg bg-neutral-800">
      {/* Video (mirrored only for yourself, hidden when camera is off) */}
      <video
        ref={videoRef}
        className={`absolute inset-0 h-full w-full object-contain ${
          peer.isLocal ? "scale-x-[-1]" : ""
        } ${showAvatar ? "invisible" : ""}`}
        autoPlay
        muted
        playsInline
      />

      {/* Avatar fallback */}
      {showAvatar && (
        <div className="absolute inset-0 flex items-center justify-center">
          {peer.userImage ? (
            <Image src={peer.userImage} alt={peer.name} fill className="object-cover" />
          ) : (
            <Avatar name={peer.name} />
          )}
        </div>
      )}

      {/* Status indicators */}
      <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-1 sm:right-2 sm:top-2">
        {!isAudioOn && (
          <div className="rounded-full bg-black/50 p-1">
            <MicOff className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" />
          </div>
        )}
        <div className="rounded-md bg-black/50 p-1">
          {!showAvatar ? (
            <Video className="h-3.5 w-3.5 text-green-500 sm:h-4 sm:w-4" />
          ) : (
            <VideoOff className="h-3.5 w-3.5 text-red-500 sm:h-4 sm:w-4" />
          )}
        </div>
      </div>

      {/* Name */}
      <div className="absolute bottom-1.5 left-1.5 z-10 max-w-[85%] sm:bottom-2 sm:left-2">
        <span className="block truncate rounded-md bg-black/50 px-2 py-0.5 text-xs font-medium text-white sm:text-sm">
          {peer.name} {peer.isLocal ? "(You)" : ""}
        </span>
      </div>
    </div>
  );
}