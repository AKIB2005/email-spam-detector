import { useEffect, useRef, useState } from "react";
import type { AttachmentMetadata } from "./contentIntelligence";

export function useLocalEvidence() {
  const [files, setFiles] = useState<AttachmentMetadata[]>([]);
  const [qr, setQr] = useState("");
  const [status, setStatus] = useState("");
  const [decoding, setDecoding] = useState(false);
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  const clearEvidence = () => { generation.current++; setFiles([]); setQr(""); setStatus(""); setDecoding(false); setRevision(n => n + 1); };
  const selectQr = async (file?: File) => {
    const token = ++generation.current;
    setQr(""); setStatus(""); setDecoding(!!file);
    if (!file) return;
    try {
      const { decodeQrFile } = await import("./localQr");
      if (token !== generation.current) return;
      const text = await decodeQrFile(file);
      if (token === generation.current) { setQr(text ?? ""); setStatus(text === null ? "No QR code decoded. This does not establish safety." : "QR decoded locally. Check email to inspect its text and URLs."); }
    } catch (e) { if (token === generation.current) setStatus(e instanceof Error ? e.message : "QR decoding failed."); }
    finally { if (token === generation.current) setDecoding(false); }
  };
  return { files, setFiles, qr, status, decoding, revision, clearEvidence, selectQr };
}
