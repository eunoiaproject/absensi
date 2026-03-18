import React, { useState, useRef } from "react";
import { db, storage } from "../firebase";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  FileText,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Paperclip,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { createNotification } from "../services/notificationService";

interface PermitFormProps {
  userId: string;
  userName: string;
  onSuccess: () => void;
}

export const PermitForm: React.FC<PermitFormProps> = ({
  userId,
  userName,
  onSuccess,
}) => {
  const [type, setType] = useState<"Sakit" | "Izin" | "Cuti">("Izin");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB");
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description) return;

    setLoading(true);
    setError(null);

    try {
      let attachmentUrl = null;

      if (file) {
        const fileRef = ref(
          storage,
          `permits/${userId}/${Date.now()}_${file.name}`,
        );
        const uploadResult = await uploadBytes(fileRef, file);
        attachmentUrl = await getDownloadURL(uploadResult.ref);
      }

      await addDoc(collection(db, "permits"), {
        userId,
        userName,
        date,
        type,
        description,
        attachmentUrl,
        status: "pending",
        createdAt: Timestamp.now(),
      });

      // Create notification for admin
      await createNotification({
        userId,
        userName,
        type: "permit",
        title: "Pengajuan Izin Baru",
        message: `${userName} mengajukan ${type} untuk tanggal ${date}.`,
        metadata: { date, type },
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        setSuccess(false);
        setDescription("");
        setFile(null);
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
          <FileText size={20} />
        </div>
        <h3 className="text-sm font-bold text-white uppercase tracking-widest">
          Pengajuan Izin
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
              Jenis Izin
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-amber-500 outline-none transition-colors"
            >
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
              <option value="Cuti">Cuti</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-amber-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
            Keterangan
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Alasan pengajuan izin..."
            rows={3}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-amber-500 outline-none transition-colors resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
            Lampiran (Opsional)
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs text-white/60 transition-all"
            >
              <Upload size={14} />
              Pilih File
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx"
            />
            {file && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[10px] text-amber-400 font-bold uppercase tracking-widest">
                <Paperclip size={12} />
                <span className="max-w-[120px] truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="hover:text-amber-300"
                >
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
          <p className="text-[9px] text-white/20">
            Maksimal 5MB (Gambar, PDF, Doc)
          </p>
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-400 text-xs"
            >
              <AlertCircle size={14} />
              {error}
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs"
            >
              <CheckCircle2 size={14} />
              Pengajuan berhasil dikirim!
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="submit"
          disabled={loading || success || !description}
          className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-white/10 disabled:text-white/20 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <>
              <Send size={18} />
              Kirim Pengajuan
            </>
          )}
        </button>
      </form>
    </div>
  );
};
