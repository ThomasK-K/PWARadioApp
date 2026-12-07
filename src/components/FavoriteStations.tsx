// FavoriteStations.tsx
import { useState } from "react";
import type { RadioStream } from "../types/types";
import "../styles/FavoriteStations.css";
import { playStream } from "../utils/playStream";
import { useRecoilState } from "recoil";
import { selectedMpdUrlState } from "../state/mpdUrls";
import { actualStreamState } from "../state/actualStream";

interface FavoriteStreamsProps {
  favoriteStreams: RadioStream[];
  onToggleFavorite: (stream: RadioStream) => void;
}

const FavoriteStreams: React.FC<FavoriteStreamsProps> = ({
  favoriteStreams,
  onToggleFavorite,
}) => {
  const [, setSelectedStream] = useState<RadioStream>();
  const [selectedUrl] = useRecoilState(selectedMpdUrlState);
  const [, setActualStream] = useRecoilState(actualStreamState);
  const handlePlayPress = async (stream: RadioStream) => {
    try {
      setSelectedStream(stream);
      setActualStream(stream.name);
      // safeSetItem("selectedStream", stream);
      playStream(stream, "mpd", selectedUrl);
    } catch (error) {
      console.error("Error handling play press:", error);
    }
  };

  if (favoriteStreams?.length === 0) {
    return (
      <p className="favorites-empty">
        Noch keine Favoriten. Markiere Sender mit dem Stern.
      </p>
    );
  }
  else if (!favoriteStreams) {
    return null;
  }
  else {
    console.log;
  }

  return (
    <div className="favorites-list">
      <ul className="favorites-grid">
        {favoriteStreams?.map((stream) => (
          <li className="favorite-tile" key={stream.name}>
            <button
              className="favorite-tile-open"
              type="button"
              onClick={() => handlePlayPress(stream)}
            >
              {
                <span className="favorite-tile-placeholder" aria-hidden="true">
                  {stream.name.charAt(0).toUpperCase()}
                </span>
              }
              <span className="favorite-tile-name">{stream.name}</span>
              {/* {stream.artists !== undefined && (
                <span className="favorite-tile-artist">{stream.artists[0]?.name}</span>
              ) } */}
            </button>
            <button
              className="favorite-tile-remove"
              type="button"
              aria-label={`${stream.name} aus Favoriten entfernen`}
              onClick={() => onToggleFavorite(stream)}
            >
              <span className="material-icons">star</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FavoriteStreams;
