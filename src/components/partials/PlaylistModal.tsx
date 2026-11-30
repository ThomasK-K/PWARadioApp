import React, { useEffect, useState } from "react";
import type { Track, Playlist } from "../../types/types";
import { getPlaylists, addTracksToPlaylist } from "../../utils/playlistUtils";
import { useRecoilState } from "recoil";
import { selectedMpdUrlState } from "../../state/mpdUrls";

interface ConfirmModalProps {
  open: boolean;
  tracks: Track[];
  onClose: (confirmed: boolean) => void;
}
export const AddTracksModal = React.memo<ConfirmModalProps>(
  ({ open, tracks, onClose }) => {
    const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(
      null,
    );
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [selectedUrl] = useRecoilState(selectedMpdUrlState);

    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          onClose(false);
        }
      };
      if (open) {
        window.addEventListener("keydown", handleKeyDown);
        const fetchPlaylists = async () => {
          const data = await getPlaylists(selectedUrl);
          setPlaylists(data);
        };
        fetchPlaylists();
      }
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open, onClose]);

    const handleSelectedPlaylist = (playlist: Playlist | null) => {
      console.log("Selected playlist: ", playlist);
      setSelectedPlaylist(playlist);
    };

    const addTracks2Playlist = async () => {
      await Promise.all(
        tracks.map((track) =>
          addTracksToPlaylist(
            selectedUrl,
            selectedPlaylist?.uri || "",
            track?.file || "",
          ),
        ),
      );
      onClose(true);
    };
    if (!open) return null;
    return (
      <div
        className="modal d-block"
        tabIndex={-1}
        style={{ background: "rgba(0,0,0,0.7)" }}
        onClick={() => onClose(false)}
      >
        <div
          className="modal-dialog modal-dialog-centered"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Playlist wählen</h5>
              <button
                type="button"
                className="btn-close"
                aria-label="Schließen"
                onClick={() => onClose(false)}
              />
            </div>

            <div className="settings-input-container">
              <label className="settings-label">Playlist:</label>
              <div className="settings-dropdown">
                <select
                  className="settings-select"
                  value={selectedPlaylist?.name || ""}
                  onChange={(e) =>
                    handleSelectedPlaylist(
                      playlists[e.target.value as unknown as number] || null,
                    )
                  }
                >
                  <option value="">Bitte Playlist auswählen</option>
                  {playlists.map((playlist, index) => (
                    <option key={index} value={index}>
                      {playlist.name}
                    </option>
                  ))}
                </select>

              </div>
                {selectedPlaylist && (
                  <p className="mt-3">
                    Ausgewählt: <strong>{selectedPlaylist.name}</strong>
                  </p>
                )}
            </div>

            <div className="modal-body">
              <p className="mb-0">
                Ausgewählte Tracks zur Playlist hinzufügen?
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onClose(false)}
              >
                Nein
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => addTracks2Playlist()}
              >
                Ja
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

AddTracksModal.displayName = "Playlist wählen";
