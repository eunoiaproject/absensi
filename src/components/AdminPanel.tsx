import React, { useState, useEffect } from "react";
import { db } from "database/absense";
import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import {
  MapPin,
  Plus,
  Trash2,
  Save,
  X,
  Navigation,
  Loader2,
  Map as MapIcon,
  ChevronDown,
  ChevronUp,
  Users,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  Eye,
  Bell,
  BellOff,
  Fingerprint,
  UserCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { MapContainer, TileLayer, Marker, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { format } from "date-fns";
import {
  AppNotification,
  subscribeToNotifications,
} from "../services/notificationService";

// Fix for Leaflet marker icons in React
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
};

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "offices" | "recap" | "permits" | "notifications" | "employees"
  >("offices");
  const [offices, setOffices] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [permits, setPermits] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedOfficeId, setExpandedOfficeId] = useState<string | null>(null);
  const [viewingAttachment, setViewingAttachment] = useState<string | null>(
    null,
  );
  const [newOffice, setNewOffice] = useState({
    name: "",
    latitude: 0,
    longitude: 0,
    radius: 100,
  });

  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubOffices = onSnapshot(collection(db, "offices"), (snapshot) => {
      setOffices(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubAttendance = onSnapshot(
      query(
        collection(db, "attendance"),
        orderBy("timestamp", "desc"),
        limit(50),
      ),
      (snapshot) => {
        setAttendance(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
    );

    const unsubPermits = onSnapshot(
      query(collection(db, "permits"), orderBy("createdAt", "desc")),
      (snapshot) => {
        setPermits(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
    );

    const unsubNotifications = subscribeToNotifications((notifs) => {
      setNotifications(notifs);
    });

    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      setUsers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubOffices();
      unsubAttendance();
      unsubPermits();
      unsubNotifications();
      unsubUsers();
    };
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, "notifications", id), { read: true });
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  };

  const handleAddOffice = async () => {
    if (!newOffice.name) return;
    try {
      await addDoc(collection(db, "offices"), newOffice);
      setIsAdding(false);
      setNewOffice({ name: "", latitude: 0, longitude: 0, radius: 100 });
    } catch (err) {
      console.error("Error adding office:", err);
    }
  };

  const handleDeleteOffice = async (id: string) => {
    try {
      await deleteDoc(doc(db, "offices", id));
      setDeletingId(null);
    } catch (err) {
      console.error("Error deleting office:", err);
    }
  };

  const handleUpdatePermitStatus = async (
    id: string,
    status: "approved" | "rejected",
  ) => {
    try {
      await updateDoc(doc(db, "permits", id), { status });
    } catch (err) {
      console.error("Error updating permit:", err);
    }
  };

  const getCurrentLocation = () => {
    navigator.geolocation.getCurrentPosition((pos) => {
      setNewOffice((prev) => ({
        ...prev,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      }));
    });
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Admin Tabs */}
      <div className="flex p-1 bg-white/5 rounded-2xl border border-white/10">
        <button
          onClick={() => setActiveTab("offices")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${
            activeTab === "offices"
              ? "bg-emerald-500 text-white"
              : "text-white/40 hover:text-white"
          }`}
        >
          <MapPin size={14} />
          Offices
        </button>
        <button
          onClick={() => setActiveTab("recap")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${
            activeTab === "recap"
              ? "bg-emerald-500 text-white"
              : "text-white/40 hover:text-white"
          }`}
        >
          <Users size={14} />
          Recap
        </button>
        <button
          onClick={() => setActiveTab("permits")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${
            activeTab === "permits"
              ? "bg-emerald-500 text-white"
              : "text-white/40 hover:text-white"
          }`}
        >
          <FileText size={14} />
          Permits
        </button>
        <button
          onClick={() => setActiveTab("employees")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${
            activeTab === "employees"
              ? "bg-emerald-500 text-white"
              : "text-white/40 hover:text-white"
          }`}
        >
          <Users size={14} />
          Staff
        </button>
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all relative ${
            activeTab === "notifications"
              ? "bg-emerald-500 text-white"
              : "text-white/40 hover:text-white"
          }`}
        >
          <Bell size={14} />
          Notif
          {notifications.some((n) => !n.read) && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border border-[#151619]" />
          )}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "offices" && (
          <motion.div
            key="offices"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
                Office Management
              </h3>
              <button
                onClick={() => setIsAdding(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-emerald-600 transition-colors"
              >
                <Plus size={14} />
                Add Office
              </button>
            </div>

            <AnimatePresence>
              {isAdding && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
                      Office Name
                    </label>
                    <input
                      type="text"
                      value={newOffice.name}
                      onChange={(e) =>
                        setNewOffice((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="e.g. Jakarta Branch"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-emerald-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
                        Latitude
                      </label>
                      <input
                        type="number"
                        value={newOffice.latitude}
                        onChange={(e) =>
                          setNewOffice((prev) => ({
                            ...prev,
                            latitude: parseFloat(e.target.value),
                          }))
                        }
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
                        Longitude
                      </label>
                      <input
                        type="number"
                        value={newOffice.longitude}
                        onChange={(e) =>
                          setNewOffice((prev) => ({
                            ...prev,
                            longitude: parseFloat(e.target.value),
                          }))
                        }
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] text-white/40 uppercase font-bold tracking-widest">
                      Radius (meters)
                    </label>
                    <input
                      type="number"
                      value={newOffice.radius}
                      onChange={(e) =>
                        setNewOffice((prev) => ({
                          ...prev,
                          radius: parseInt(e.target.value),
                        }))
                      }
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>

                  {/* Preview Map */}
                  <div className="h-40 w-full rounded-2xl overflow-hidden border border-white/10 bg-black/40">
                    <MapContainer
                      center={[
                        newOffice.latitude || 0,
                        newOffice.longitude || 0,
                      ]}
                      zoom={15}
                      style={{ height: "100%", width: "100%" }}
                      zoomControl={false}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Marker
                        position={[
                          newOffice.latitude || 0,
                          newOffice.longitude || 0,
                        ]}
                      />
                      <Circle
                        center={[
                          newOffice.latitude || 0,
                          newOffice.longitude || 0,
                        ]}
                        radius={newOffice.radius}
                        pathOptions={{
                          color: "#10b981",
                          fillColor: "#10b981",
                          fillOpacity: 0.2,
                        }}
                      />
                      <MapUpdater
                        center={[
                          newOffice.latitude || 0,
                          newOffice.longitude || 0,
                        ]}
                      />
                    </MapContainer>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={getCurrentLocation}
                      className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <Navigation size={14} />
                      Use Current GPS
                    </button>
                    <button
                      onClick={handleAddOffice}
                      className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <Save size={14} />
                      Save Office
                    </button>
                    <button
                      onClick={() => setIsAdding(false)}
                      className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-3">
              {loading ? (
                <div className="flex justify-center p-12">
                  <Loader2 className="animate-spin text-white/20" size={32} />
                </div>
              ) : offices.length === 0 ? (
                <div className="p-12 text-center bg-white/5 rounded-3xl border border-white/10">
                  <p className="text-sm text-white/20">No offices configured</p>
                </div>
              ) : (
                offices.map((office) => (
                  <div
                    key={office.id}
                    className="bg-white/5 rounded-3xl border border-white/10 overflow-hidden"
                  >
                    <div className="p-4 flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                          <MapPin size={20} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">
                            {office.name}
                          </h4>
                          <p className="text-[10px] text-white/40 font-mono">
                            {office.latitude.toFixed(4)},{" "}
                            {office.longitude.toFixed(4)} • {office.radius}m
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            setExpandedOfficeId(
                              expandedOfficeId === office.id ? null : office.id,
                            )
                          }
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all border ${
                            expandedOfficeId === office.id
                              ? "bg-emerald-500 border-emerald-400 text-white"
                              : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                          }`}
                        >
                          <MapIcon size={14} />
                          <span className="text-[10px] font-bold uppercase tracking-widest">
                            {expandedOfficeId === office.id
                              ? "Hide Map"
                              : "View Map"}
                          </span>
                          {expandedOfficeId === office.id ? (
                            <ChevronUp size={14} />
                          ) : (
                            <ChevronDown size={14} />
                          )}
                        </button>
                        <button
                          onClick={() => setDeletingId(office.id)}
                          className="p-2 text-white/20 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {expandedOfficeId === office.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 240, opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="w-full bg-black/40 border-t border-white/5"
                        >
                          <MapContainer
                            center={[office.latitude, office.longitude]}
                            zoom={16}
                            style={{ height: "100%", width: "100%" }}
                          >
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <Marker
                              position={[office.latitude, office.longitude]}
                            />
                            <Circle
                              center={[office.latitude, office.longitude]}
                              radius={office.radius}
                              pathOptions={{
                                color: "#10b981",
                                fillColor: "#10b981",
                                fillOpacity: 0.2,
                              }}
                            />
                          </MapContainer>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "recap" && (
          <motion.div
            key="recap"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
              Rekap Kehadiran
            </h3>
            <div className="space-y-3">
              {attendance.map((record) => (
                <div
                  key={record.id}
                  className="p-4 bg-white/5 rounded-3xl border border-white/10"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/60">
                        <Clock size={16} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {record.userName}
                        </h4>
                        <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">
                          {record.type.replace("-", " ")}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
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
                  <div className="flex items-center justify-between text-[10px] text-white/40 font-mono">
                    <span>
                      {format(
                        record.timestamp.toDate(),
                        "dd MMM yyyy • HH:mm:ss",
                      )}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={10} />
                      {record.latitude.toFixed(4)},{" "}
                      {record.longitude.toFixed(4)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === "permits" && (
          <motion.div
            key="permits"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
              Daftar Izin
            </h3>
            <div className="space-y-3">
              {permits.map((permit) => (
                <div
                  key={permit.id}
                  className="p-5 bg-white/5 rounded-3xl border border-white/10 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
                        <FileText size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {permit.userName}
                        </h4>
                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">
                          {permit.type} • {permit.date}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                        permit.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : permit.status === "rejected"
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : "bg-white/10 text-white/40 border-white/10"
                      }`}
                    >
                      {permit.status}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs text-white/60 leading-relaxed italic">
                      "{permit.description}"
                    </p>

                    {permit.attachmentUrl && (
                      <div className="flex items-center gap-3">
                        <div
                          className="relative group cursor-pointer"
                          onClick={() =>
                            setViewingAttachment(permit.attachmentUrl)
                          }
                        >
                          {permit.attachmentUrl.match(
                            /\.(jpg|jpeg|png|gif|webp)/i,
                          ) ? (
                            <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10">
                              <img
                                src={permit.attachmentUrl}
                                alt="Attachment"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Eye size={16} className="text-white" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-1 group-hover:bg-white/10 transition-colors">
                              <FileText size={20} className="text-white/40" />
                              <span className="text-[8px] text-white/20 font-bold uppercase">
                                DOC
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">
                            Lampiran
                          </span>
                          <a
                            href={permit.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 font-bold uppercase tracking-widest"
                          >
                            <ExternalLink size={10} />
                            Buka File
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {permit.status === "pending" && (
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() =>
                          handleUpdatePermitStatus(permit.id, "approved")
                        }
                        className="flex-1 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border border-emerald-500/20"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() =>
                          handleUpdatePermitStatus(permit.id, "rejected")
                        }
                        className="flex-1 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border border-rose-500/20"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === "notifications" && (
          <motion.div
            key="notifications"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
                Pusat Notifikasi
              </h3>
              <button
                onClick={() =>
                  notifications.forEach(
                    (n) => !n.read && handleMarkAsRead(n.id!),
                  )
                }
                className="text-[10px] text-white/20 hover:text-white uppercase tracking-widest font-bold"
              >
                Mark all as read
              </button>
            </div>

            <div className="space-y-3">
              {notifications.length === 0 ? (
                <div className="p-12 text-center bg-white/5 rounded-3xl border border-white/10">
                  <BellOff className="mx-auto text-white/10 mb-3" size={32} />
                  <p className="text-sm text-white/20">Tidak ada notifikasi</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => !notif.read && handleMarkAsRead(notif.id!)}
                    className={`p-4 rounded-3xl border transition-all cursor-pointer ${
                      notif.read
                        ? "bg-white/5 border-white/10 opacity-60"
                        : "bg-emerald-500/5 border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-xl ${
                          notif.type === "permit"
                            ? "bg-amber-500/10 text-amber-400"
                            : notif.type === "attendance_alert"
                              ? "bg-rose-500/10 text-rose-400"
                              : "bg-emerald-500/10 text-emerald-400"
                        }`}
                      >
                        {notif.type === "permit" ? (
                          <FileText size={16} />
                        ) : notif.type === "attendance_alert" ? (
                          <AlertCircle size={16} />
                        ) : (
                          <Bell size={16} />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h4
                            className={`text-sm font-bold ${notif.read ? "text-white/60" : "text-white"}`}
                          >
                            {notif.title}
                          </h4>
                          <span className="text-[10px] text-white/20 font-mono">
                            {format(notif.createdAt.toDate(), "HH:mm")}
                          </span>
                        </div>
                        <p className="text-xs text-white/40 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                      {!notif.read && (
                        <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "employees" && (
          <motion.div
            key="employees"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
              Daftar Karyawan
            </h3>
            <div className="space-y-3">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="p-4 bg-white/5 rounded-3xl border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                        <Users size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {user.displayName || "No Name"}
                        </h4>
                        <p className="text-[10px] text-white/40 font-mono">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                        user.role === "admin"
                          ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                          : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      }`}
                    >
                      {user.role}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-3 border-t border-white/5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-1.5 rounded-lg ${user.faceRegistered ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-white/20"}`}
                      >
                        <UserCheck size={14} />
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-widest ${user.faceRegistered ? "text-emerald-400" : "text-white/20"}`}
                      >
                        Face ID
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-1.5 rounded-lg ${user.fingerprintRegistered ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-white/20"}`}
                      >
                        <Fingerprint size={14} />
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-widest ${user.fingerprintRegistered ? "text-emerald-400" : "text-white/20"}`}
                      >
                        Fingerprint
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachment Viewer Modal */}
      <AnimatePresence>
        {viewingAttachment && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-4xl max-h-[80vh] flex flex-col items-center"
            >
              <button
                onClick={() => setViewingAttachment(null)}
                className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
              >
                <X size={24} />
              </button>

              {viewingAttachment.match(/\.(jpg|jpeg|png|gif|webp)/i) ? (
                <img
                  src={viewingAttachment}
                  alt="Full Attachment"
                  className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-64 bg-white/5 rounded-3xl border border-white/10 flex flex-col items-center justify-center gap-4">
                  <FileText size={64} className="text-white/20" />
                  <p className="text-white/60 font-bold uppercase tracking-widest">
                    Dokumen Lampiran
                  </p>
                  <a
                    href={viewingAttachment}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl transition-all flex items-center gap-2"
                  >
                    <ExternalLink size={18} />
                    Unduh / Lihat Dokumen
                  </a>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deletingId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-xs bg-[#151619] border border-white/10 rounded-3xl p-6 shadow-2xl"
            >
              <div className="w-12 h-12 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-400 mb-4 mx-auto">
                <Trash2 size={24} />
              </div>
              <h4 className="text-center font-bold text-white mb-2">
                Delete Office?
              </h4>
              <p className="text-center text-xs text-white/40 mb-6 leading-relaxed">
                This action cannot be undone. All geofencing for this location
                will be disabled.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingId(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteOffice(deletingId)}
                  className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
