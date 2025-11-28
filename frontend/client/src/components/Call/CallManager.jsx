// frontend/src/components/Call/CallManager.jsx
import { useCall } from "../../context/CallContext";
import AppelEntrant from "./AppelEntrant";
import AppelEnCours from "./AppelEnCours";

export default function CallManager() {
  const { callState } = useCall();

  // Show incoming call modal
  if (callState.isIncoming && !callState.isInCall) {
    return <AppelEntrant />;
  }

  // Show active call interface
  if (callState.isInCall) {
    return <AppelEnCours />;
  }

  // No call active
  return null;
}