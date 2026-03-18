import React from "react";
import { format } from "date-fns";
import { Clock, CheckCircle2, XCircle, MapPin } from "lucide-react";

interface AttendanceRecord {
  id: string;
  timestamp: any;
  type: "clock-in" | "clock-out";
  status: "success" | "failed";
  attendanceStatus: "Hadir" | "Izin" | "Tidak Hadir";
  reason?: string;
  latitude: number;
  longitude: number;
}

interface AttendanceHistoryProps {
  records: AttendanceRecord[];
}

export const AttendanceHistory: React.FC<AttendanceHistoryProps> = ({
  records,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
          Rekap Detail
        </h3>
        <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">
            {records.length} Records
          </span>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="p-12 text-center bg-white/5 rounded-3xl border border-white/10">
          <p className="text-sm text-white/20">Belum ada data absensi</p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((record) => (
            <div
              key={record.id}
              className="p-4 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-xl ${
                      record.attendanceStatus === "Hadir"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : record.attendanceStatus === "Izin"
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {record.type === "clock-in" ? (
                      <Clock size={18} />
                    ) : (
                      <Clock size={18} className="rotate-180" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white capitalize">
                      {record.type.replace("-", " ")}
                    </h4>
                    <p className="text-[10px] text-white/40 font-mono">
                      {format(record.timestamp.toDate(), "EEEE, dd MMM yyyy")}
                    </p>
                  </div>
                </div>
                <div
                  className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                    record.attendanceStatus === "Hadir"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : record.attendanceStatus === "Izin"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                  }`}
                >
                  {record.attendanceStatus}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/5">
                <div className="flex items-center gap-2 text-[10px] text-white/40">
                  <Clock size={12} />
                  <span>{format(record.timestamp.toDate(), "HH:mm:ss")}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/40">
                  <MapPin size={12} />
                  <span>
                    {record.latitude.toFixed(4)}, {record.longitude.toFixed(4)}
                  </span>
                </div>
              </div>

              {record.reason && (
                <div className="mt-2 p-2 bg-rose-500/5 rounded-lg border border-rose-500/10">
                  <p className="text-[10px] text-rose-400/60 italic leading-relaxed">
                    {record.reason}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
