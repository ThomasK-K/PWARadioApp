import { atom } from "recoil";
import { safeGetItem, safeSetItem } from "../utils/storageUtils";

export interface messageType {
  type: "Error" | "Warning" | "Info" | "";
  name: string;
  message: string;
}
  
// Atom für das Songupdate-Intervall
export const actualStreamState  = atom<string>({
  key: "actualStream",
  default: '', // Standardintervall in Sekunden
  effects: [
    ({ onSet, setSelf }) => {
      // Lade gespeicherten Stream 
      const stream = safeGetItem<string>("actualStream", '');
      setSelf(stream);

      // Speichere aktuelle Stream bei Änderungen
      onSet((stream) => {
        safeSetItem("actualStream", stream);
      });
    },
  ],
});

export const messageState  = atom<messageType>({
  key: "message",
  default: { type: "", name: "", message: "" }, 
  effects: [
    ({ onSet, setSelf }) => {
      // Lade gespeichertes Intervall beim Start
      const mes = safeGetItem<messageType>("message", { type: "", name: "", message: "" }  );
      setSelf(mes);

      // Speichere bei Änderungen
      onSet((newValue) => {
        safeSetItem("message", newValue);
      });
    },
  ],
});
