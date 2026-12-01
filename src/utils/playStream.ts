// import { useAudioPlayer } from "../hooks/useAudioPlayer";
// import { selectedMpdUrlState } from "../state/mpdUrls";
import type { RadioStream } from "../types/types";
import { useRecoilState } from 'recoil';
import { messageState } from "../state/actualStream";


export const playStream = async (track: RadioStream, radioMode: string, selectedUrl: string) : Promise<void> => {
  // const { play } = useAudioPlayer();
  // const [selectedUrl] = useRecoilState(selectedMpdUrlState);
  const [message, setMessage] = useRecoilState(messageState);

  // Implementation for playing the stream
  try {
    if (radioMode === "local") {
      // await play(stream.url);
    } else if (radioMode === "mpd") {
      // setActStreamState(stream.name);
      // !selectedUrl && throw new Error("Keine URL ausgewählt");
      await fetch(`${selectedUrl}/playuri?uri=${track.url}`, {
        method: "GET",
      });
    }
  } catch (error) {
    // console.log("Error handling play press:", error);
    setMessage({
      type: "Error",
      name: "PlayStreamError",
      message: `Fehler beim Abspielen des Streams ${track.name}.`,
    });
  }
};

export const playPlaylist = async (stationName: string,selectedUrl: string) : Promise<void> => {
  try {
    
      await fetch(`${selectedUrl}/playplaylist?name=${stationName}`, {
        method: "GET",
      });
    }
  catch (error) {
    console.log("Error handling play press:", error);
  }
};
export const MPDstatus = async (selectedUrl: string) : Promise<Error|any> => {
  try {
    const response =await fetch(`${selectedUrl}`, {
      method: "GET",
    });
    return await response.json();
  } catch (error ) {
    console.log("Error handling status request:", error);
    return error instanceof Error ? error : new Error(String(error));
  }
};