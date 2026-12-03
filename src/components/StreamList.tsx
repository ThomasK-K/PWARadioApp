import React, { useEffect, useState } from "react";
import "../styles/StreamList.css";
import type { RadioStation, RadioStream } from "../types/types";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { useRecoilState } from "recoil";
import { selectedMpdUrlState } from "../state/mpdUrls";
import { playPlaylist, playStream } from "../utils/playStream";
import { actualStreamState, messageState } from "../state/actualStream";
import { deleteStreamFromPlaylist } from "../utils/playlistUtils";

interface StreamListProps {
  station?: RadioStation;
  onBack: () => void;
  favoriteStreams: RadioStream[];
  onToggleFavorite: (stream: RadioStream) => void;
}

interface PlaylistContentTrack {
  name?: string;
  title?: string;
  file?: string;
  uri?: string;
  url?: string;
  artists?: RadioStream["artists"];
}

export const StreamList: React.FC<StreamListProps> = ({
  station,
  onBack,
  favoriteStreams,
  onToggleFavorite,
}) => {
  const [streams, setStreams] = useState<RadioStream[]>([]);
  const [selectedUrl] = useRecoilState(selectedMpdUrlState);
  const [isLoading, setIsLoading] = useState(false);
  const { isPlaying, currentUrl } = useAudioPlayer();
  const [, setActualStream] = useRecoilState(actualStreamState);
  const [, setMessage] = useRecoilState(messageState);

  useEffect(() => {
    if (!station?.name || !selectedUrl) return;

    const loadStreams = async () => {
      setIsLoading(true);

      try {
        const apiUrl = `${selectedUrl}/playlistcontent?name=${station.name}`;
        const response = await fetch(apiUrl);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data: { data?: PlaylistContentTrack[] } = await response.json();
        const parsedTracks = Array.isArray(data?.data)
          ? data.data.map((track, index) => ({
              id: String(index + 1),
              name:
                track.name || track.title || track.file || `Track ${index + 1}`,
              url: track.uri || track.file || track.url || "",
              artists: track.artists || [],
            }))
          : [];

        setStreams(parsedTracks);
      } catch (e) {
        console.error("Error loading streams:", e);
        // setError("Fehler beim Laden der Streams");
        setMessage({
          type: "Error",
          name: "LoadStreamsError",
          message: "Fehler beim Laden der Streams",
        });
        setStreams([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadStreams();
  }, [station?.name, selectedUrl, setMessage]);

  const handleDeleteStream = async (stream: RadioStream) => {
    setStreams((prevStreams) => prevStreams.filter((s) => s.id !== stream.id));
    await deleteStreamFromPlaylist(selectedUrl, station?.url, stream.url);
  };

  const handlePlayPress = async (stream: RadioStream | undefined) => {
    try {
      if (!stream) return;
      setActualStream(stream.name);
      setMessage({
        type: "Warning",
        name: stream.name,
        message: "... wird abgespielt",
      });
      await playStream(stream, "mpd", selectedUrl);
    } catch {
      setMessage({
        type: "Error",
        name: "PlayStreamError",
        message: `Fehler beim Abspielen des Streams ${stream?.url}.`,
      });
    }
  };
  const handlePlayPlaylist = async (station: RadioStation | undefined) => {
    try {
      if (!station?.name) return;
      await playPlaylist(station.name, selectedUrl);
    } catch {
      setMessage({
        type: "Error",
        name: "PlayPlaylistError",
        message: `Fehler beim Abspielen der Playlist ${station?.name}.`,
      });
    }
  };

  return (
    <div className="stream-list-container">
      <div className="stream-list-header">
        <button className="back-button" onClick={onBack} aria-label="Zurück">
          <span className="material-icons">arrow_back</span>
        </button>

        <button
          className={"stream-button"}
          onClick={() => handlePlayPlaylist(station)}
        >
          <h2>{station?.name || "Streams"}</h2>
        </button>
      </div>

      {isLoading ? (
        <div className="loading-indicator">Lade Streams...</div>
      ) : (
        <ul className="stream-list">
          {streams.map((stream) => {
            const isCurrentlyPlaying = currentUrl === stream.url && isPlaying;

            return (
              <li key={stream.name} className="stream-item">
                <div className="station-content">
                  <div
                    className={`stream-button ${
                      isCurrentlyPlaying ? "playing" : ""
                    }`}
                    // disabled={isLoading}
                  >
                    <div className="stream-info">
                      <div className="stream-name">{stream.name}</div>
                      <div className="stream-name">
                        {stream.artists?.[0]?.name}
                      </div>
                    </div>
                    <div>
                      <div
                        className="play-button"
                        onClick={() => handlePlayPress(stream)}
                      >
                        {isLoading && currentUrl === stream.url ? (
                          <span className="material-icons">radio</span>
                        ) : (
                          <span className="material-icons">
                            {isCurrentlyPlaying ? "pause" : "play_arrow"}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          handleDeleteStream(stream);
                        }}
                        className="action-button delete"
                        aria-label="URL löschen"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  className="favorite-toggle"
                  type="button"
                  aria-label={
                    favoriteStreams.some((s) => s.name === stream.name)
                      ? `${stream.name} aus Favoriten entfernen`
                      : `${stream.name} zu Favoriten hinzufügen`
                  }
                  aria-pressed={favoriteStreams.some(
                    (s) => s.name === stream.name,
                  )}
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleFavorite(stream);
                  }}
                >
                  <span className="material-icons">
                    {favoriteStreams.some((s) => s.name === stream.name)
                      ? "star"
                      : "star_border"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
