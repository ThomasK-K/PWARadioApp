import { useState, useEffect } from "react";
import type { Playlist as PlaylistType, RadioStream } from "./types/types";
import "./App.css";
import type { TabData } from "./components/TabContainer";
import TabContainer from "./components/TabContainer";
import SenderList from "./components/SenderList";
import FavoriteStations from "./components/FavoriteStations";
import Settings from "./components/Settings";
import Playlist from "./components/PlayList";
import { PlayerControl } from "./components/PlayerControl";
import { fetchMPDPlaylists } from "../src/data/fetchMPDPlaylists";
import { useLocalStorageCleanup } from "../src/utils/localStorageCleanup";
import { safeGetItem, safeSetItem } from "./utils/storageUtils";
import { MPDstatus } from "./utils/playStream";
import "./styles/UpdateNotification.css";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import { useRecoilState } from "recoil";
import { messageState } from "./state/actualStream";
import { selectedMpdUrlState } from "../src/state/mpdUrls";


function App() {
  // Bereinige localStorage beim App-Start
  useLocalStorageCleanup();

  // Prüfe die Online/Offline-Verbindung
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [newVersionAvailable, setNewVersionAvailable] =
    useState<boolean>(false);
  const [selectedUrl] = useRecoilState(selectedMpdUrlState);
  const [stations, setStations] = useState<PlaylistType[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistType[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [favoriteStreams, setFavoriteStreams] = useState<RadioStream[]>(
    safeGetItem<RadioStream[]>("favoriteStreams", []),
  );
  const [message, setMessage] = useRecoilState(messageState);

  function filterByName<T extends { name: string }>(
    items: T[],
    name: string,
  ): T[] {
    return items.filter((item) => item.name === name);
  }
  const toggleFavorite = (stream: RadioStream) => {
    setFavoriteStreams(
      filterByName(favoriteStreams, stream.name).length > 0
        ? favoriteStreams.filter((s) => s.name !== stream.name)
        : [...favoriteStreams, stream],
    );
    // safeSetItem(
    //   "favoriteStreams",
    //   filterByName(favoriteStreams, stream.name).length > 0
    //     ? favoriteStreams.filter((s) => s.name !== stream.name)
    //     : [...favoriteStreams, stream],
    // );
  };

  useEffect(() => {
    const fetchStatus = async () => {
      setIsOnline(false);
      if (selectedUrl) {
        const status = await MPDstatus(selectedUrl);
        if (status instanceof Error) {
          console.log("Error fetching MPD status:", status);
          setIsOnline(false);
        } else if (status === undefined || status.success === false)
          setIsOnline(false);
        else setIsOnline(true);
      }
    };
    fetchStatus();
  }, []);

  useEffect(() => {
    if (!selectedUrl) {
      console.warn("Keine URL ausgewählt");

      setStations([]);
      setPlaylists([]);
    }
    const loadStations = async () => {
      if (!selectedUrl) {
        // console.warn("Keine URL ausgewählt");
        setMessage({
          type: "Error",
          name: "NoUrlSelected",
          message: "Keine URL ausgewählt.",
        });
        return;
      }

      try {
        const apiUrl = `${selectedUrl}/getPlaylistsByType?type=m3u`;
        const response = await fetchMPDPlaylists(apiUrl);
        setStations(response);

      } catch (e) {
        // console.error("Fehler beim Laden der Stationen:", e);
        setMessage({
          type: "Error",
          name: "StationsError",
          message: "Die Stationen konnten nicht geladen werden.",
        }); 
        setStations([]);
      }
    };

    const loadPlaylists = async () => {
      if (!selectedUrl) {
        console.warn("Keine URL ausgewählt");
        return;
      }

      try {
        const apiUrl = `${selectedUrl}/getPlaylistsByType?type=tidal`;
        // console.log("Versuche Playlists zu laden von:", apiUrl);
        const response = await fetchMPDPlaylists(apiUrl);
        setPlaylists(response);

      } catch (e) {
        setMessage({
          type: "Error",
          name: "PlaylistsError",
          message: "Die Playlists konnten nicht geladen werden.",
        });
        // console.error("Fehler beim Laden der Playlists:", e);
        setPlaylists([]);
      }
    };

    try {
      if (isOnline) {
        loadStations();
        loadPlaylists();
      }
    } catch (error) {
      // console.error("Unerwarteter Fehler:", error);
      setMessage({
        type: "Error",
        name: "UnexpectedError",
        message: "Ein unerwarteter Fehler ist aufgetreten.",
      });
    }
  }, [selectedUrl, reloadKey]);

  // Aktiver Tab
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    return localStorage.getItem("activeTab") || "sender";
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleUpdateAvailable = () => setNewVersionAvailable(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Überprüfe, ob eine PWA-Aktualisierung verfügbar ist
    window.addEventListener("sw-update-available", handleUpdateAvailable);

    // System-Farbschema änderungen überwachen
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleThemeChange = (e: MediaQueryListEvent) => {
      if (localStorage.getItem("theme") === "system") {
        document.documentElement.dataset.theme = e.matches ? "dark" : "light";
      }
    };

    mediaQuery.addEventListener("change", handleThemeChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("sw-update-available", handleUpdateAvailable);


      mediaQuery.removeEventListener("change", handleThemeChange);
    };
  }, []);

  // Speichere den aktiven Tab im LocalStorage
  useEffect(() => {
    localStorage.setItem("activeTab", activeTabId);
  }, [activeTabId]);

  useEffect(() => {
    localStorage.setItem("favoriteStations", JSON.stringify(favoriteStreams));
    // console.log('Gespeicherte Favoriten:', localStorage.getItem('favoriteStations')) // Debugging line to check if the favorites are being saved correctly
  }, [favoriteStreams]);

  const updateApp = () => {
    // Eine benutzerdefinierte Funktion, die den Service Worker aktualisiert
    window.location.reload();
  };
  const MessageHandling = (
    <section
      className="app-status-area"
      aria-label="Anwendungsnachrichten"
      aria-live="polite"
    >
      {
        (message.type === "Error" && (
          <div
            className="status-message status-error"
            onClick={() => setMessage({ type: "", name: "", message: "" })}
          >
            <div>
              <strong>{message?.name}</strong>
              <p>{message?.message}</p>
            </div>
          </div>
        )) ||
          (message.type === "Info" && (
            <div
              className="status-message status-info"
              onClick={() => setMessage({ type: "", name: "", message: "" })}
            >
              <div>
                <strong>{message?.name}</strong>
                <p>{message?.message}</p>
              </div>
            </div>
          )) ||
          (message.type === "Warning" && (
            <div
              className="status-message status-warning"
              onClick={() => setMessage({ type: "", name: "", message: "" })}
            >
              <div>
                <strong>{message?.name}</strong>
                <p>{message?.message}</p>
              </div>
            </div>
          )) ||
          true // Fallback to avoid rendering nothing if message type doesn't match any known type
      }
      {!selectedUrl && (
        <div className="status-message status-warning">
          <div>
            <strong>Keine Server-Adresse ausgewählt</strong>
            <p>Wähle unter Einstellungen einen MPD-Server aus.</p>
          </div>
        </div>
      )}

      {newVersionAvailable && (
        <div className="status-message status-info">
          <div>
            <strong>Aktualisierung verfügbar</strong>
            <p>Eine neue Version ist bereit zur Installation.</p>
          </div>
          <button onClick={updateApp} className="status-action">
            Aktualisieren
          </button>
        </div>
      )}
    </section>
  );
  // Tab-Definition
  const tabs: TabData[] = [
    {
      id: "tidal",
      label: "Tidal",
      content: (
        <Playlist
          playlists={playlists}
          favoriteStreams={favoriteStreams}
          onToggleFavorite={toggleFavorite}
        />
      ),
    },
    {
      id: "sender",
      label: "Sender",
      content: (
        <SenderList
          stations={stations}
          onStationDeleted={() => setReloadKey((key) => key + 1)}
          onStationAdded={() => setReloadKey((key) => key + 1)}
          favoriteStreams={favoriteStreams}
          onToggleFavorite={toggleFavorite}
        />
      ),
    },
    {
      id: "favorites",
      label: "Fav",
      content: (
        <FavoriteStations
          favoriteStreams={favoriteStreams}
          onToggleFavorite={toggleFavorite}
        />
      ),
    },
    {
      id: "player",
      label: "Player",
      content: <PlayerControl />,
    },

    {
      id: "settings",
      label: "Setup",
      content: <Settings />,
    },
  ];

  return (
    <div className="app-container">
      <header>
        <h1>Radio Streaming App</h1>
        <div className={`connection-status ${isOnline ? "online" : "offline"}`}>
          {isOnline ? "Online" : "Offline"}
        </div>
      </header>
      {message && <>{MessageHandling}</>}
      <TabContainer
        tabs={tabs}
        defaultTab={activeTabId}
        onTabChange={(tabId) => setActiveTabId(tabId)}
      />
    </div>
  );
}

export default App;
