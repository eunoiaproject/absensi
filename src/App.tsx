import React, { useState, useEffect } from "react";
import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  User as FirebaseUser,
} from "mysql/auth";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  getDocs,
} from "mysql/store";
import { auth, db } from "./mysql";
import { createNotification } from "./services/notificationService";
import { BiometricScanner } from "./components/BiometricScanner";
import { LocationCheck } from "./components/LocationCheck";
import { AttendanceHistory } from "./components/AttendanceHistory";
import { AdminPanel } from "./components/AdminPanel";
import { PermitForm } from "./components/PermitForm";
import {
  LogOut,
  User as UserIcon,
  Shield,
  Fingerprint,
  ScanFace,
  LayoutDashboard,
  History,
  Settings,
  AlertTriangle,
  Building2,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Default Office (e.g., Google HQ or user's current location)
const DEFAULT_OFFICE = {
  id: "main-office",
  name: "Main Office HQ",
  latitude: -6.2, // Jakarta default for demo
  longitude: 106.816666,
  radius: 100, // 100 meters
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "history" | "settings" | "admin"
  >("dashboard");
  const [isWithinRange, setIsWithinRange] = useState(false);
  const [currentDistance, setCurrentDistance] = useState(0);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [activeAction, setActiveAction] = useState<
    "none" | "clock-in" | "clock-out" | "permit"
  >("none");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const docRef = doc(db, "users", u.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setProfile(docSnap.data());
        } else {
          const isAdminEmail = u.email === "Edoerpino7@gmail.com";
          const newProfile = {
            uid: u.uid,
            name: u.displayName || "Worker",
            email: u.email,
            role: isAdminEmail ? "admin" : "worker",
            faceRegistered: true,
            fingerprintRegistered: true,
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }

        // Listen for attendance records
        const q = query(
          collection(db, "attendance"),
          where("userId", "==", u.uid),
          orderBy("timestamp", "desc"),
          limit(10),
        );

        const unsubRecords = onSnapshot(q, (snapshot) => {
          setAttendanceRecords(
            snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
          );
        });

        // Ensure office exists for demo
        const officeRef = doc(db, "offices", DEFAULT_OFFICE.id);
        const officeSnap = await getDoc(officeRef);
        if (!officeSnap.exists()) {
          // Try to get current location to make the demo work for the user
          navigator.geolocation.getCurrentPosition((pos) => {
            setDoc(officeRef, {
              ...DEFAULT_OFFICE,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          });
        }

        setLoading(false);
        return () => unsubRecords();
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleAttendance = async (
    type: "clock-in" | "clock-out",
    biometricSuccess: boolean,
  ) => {
    if (!user) return;
    setIsVerifying(true);
    setError(null);

    try {
      const pos = await new Promise<GeolocationPosition>((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej),
      );

      const now = new Date();
      const isLateClockOut =
        type === "clock-out" && now.getHours() >= 17 && now.getMinutes() >= 30;

      const record = {
        userId: user.uid,
        userName: user.displayName,
        timestamp: Timestamp.now(),
        type,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        status: isWithinRange && biometricSuccess ? "success" : "failed",
        attendanceStatus:
          isWithinRange && biometricSuccess ? "Hadir" : "Tidak Hadir",
        reason: !isWithinRange
          ? "Out of office range"
          : !biometricSuccess
            ? "Biometric verification failed"
            : null,
        officeId: DEFAULT_OFFICE.id,
      };

      await addDoc(collection(db, "attendance"), record);

      // Create notifications for admin
      if (record.status === "failed") {
        await createNotification({
          userId: user.uid,
          userName: user.displayName || "Worker",
          type: "attendance_alert",
          title: "Gagal Absensi",
          message: `${user.displayName} gagal melakukan ${type}: ${record.reason}`,
          metadata: { type, reason: record.reason },
        });
        setError(`Attendance Failed: ${record.reason}`);
      } else if (isLateClockOut) {
        await createNotification({
          userId: user.uid,
          userName: user.displayName || "Worker",
          type: "attendance_alert",
          title: "Lembur / Pulang Terlambat",
          message: `${user.displayName} melakukan clock-out pada ${now.toLocaleTimeString()}.`,
          metadata: { type, time: now.toLocaleTimeString() },
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-emerald-500 font-bold tracking-widest uppercase"
        >
          Absensi Pro
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-emerald-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.1)]">
            <Shield className="text-emerald-400" size={40} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Absensi Pro
          </h1>
          <p className="text-white/40 mb-12 text-sm leading-relaxed">
            Secure biometric attendance system with GPS geofencing. Sign in to
            access your worker dashboard.
          </p>
          <button
            onClick={handleLogin}
            className="w-full py-4 px-6 bg-white text-black font-bold rounded-2xl hover:bg-emerald-500 hover:text-white transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-xl"
          >
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#050505]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-lg mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Shield size={18} className="text-white" />
            </div>
            <span className="font-bold tracking-tight text-lg">
              Absensi Pro
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-white/5 rounded-full transition-colors text-white/40 hover:text-rose-400"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-6 pt-24 pb-32">
        <AnimatePresence mode="wait">
          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Profile Card */}
              <div className="flex items-center gap-4 p-4 bg-white/5 rounded-3xl border border-white/10">
                <img
                  src={
                    user.photoURL ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`
                  }
                  alt="Avatar"
                  className="w-14 h-14 rounded-2xl object-cover border border-white/10"
                />
                <div>
                  <h2 className="font-bold text-lg leading-none mb-1">
                    {user.displayName}
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20">
                      {profile?.role || "Worker"}
                    </span>
                    <span className="text-xs text-white/40">{user.email}</span>
                  </div>
                </div>
              </div>

              {/* Location Status */}
              <LocationCheck
                office={DEFAULT_OFFICE}
                onLocationVerified={(verified, dist) => {
                  setIsWithinRange(verified);
                  setCurrentDistance(dist);
                }}
              />

              {/* Error Alert */}
              {error && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3"
                >
                  <AlertTriangle className="text-rose-400 shrink-0" size={20} />
                  <p className="text-sm text-rose-400 font-medium">{error}</p>
                </motion.div>
              )}

              {/* Quick Actions */}
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() =>
                    setActiveAction(
                      activeAction === "clock-in" ? "none" : "clock-in",
                    )
                  }
                  className={`p-4 rounded-3xl border transition-all flex flex-col items-center gap-2 ${
                    activeAction === "clock-in"
                      ? "bg-emerald-500 border-emerald-400 shadow-lg shadow-emerald-500/20"
                      : "bg-white/5 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <ScanFace
                    size={24}
                    className={
                      activeAction === "clock-in"
                        ? "text-white"
                        : "text-emerald-400"
                    }
                  />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    Hadir
                  </span>
                </button>
                <button
                  onClick={() =>
                    setActiveAction(
                      activeAction === "clock-out" ? "none" : "clock-out",
                    )
                  }
                  className={`p-4 rounded-3xl border transition-all flex flex-col items-center gap-2 ${
                    activeAction === "clock-out"
                      ? "bg-rose-500 border-rose-400 shadow-lg shadow-rose-500/20"
                      : "bg-white/5 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <Fingerprint
                    size={24}
                    className={
                      activeAction === "clock-out"
                        ? "text-white"
                        : "text-rose-400"
                    }
                  />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    Pulang
                  </span>
                </button>
                <button
                  onClick={() =>
                    setActiveAction(
                      activeAction === "permit" ? "none" : "permit",
                    )
                  }
                  className={`p-4 rounded-3xl border transition-all flex flex-col items-center gap-2 ${
                    activeAction === "permit"
                      ? "bg-amber-500 border-amber-400 shadow-lg shadow-amber-500/20"
                      : "bg-white/5 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <FileText
                    size={24}
                    className={
                      activeAction === "permit"
                        ? "text-white"
                        : "text-amber-400"
                    }
                  />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    Izin
                  </span>
                </button>
              </div>

              {/* Biometric Actions */}
              <AnimatePresence mode="wait">
                {activeAction === "permit" && (
                  <motion.div
                    key="permit-form"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <PermitForm
                      userId={user.uid}
                      userName={user.displayName || "Worker"}
                      onSuccess={() => setActiveAction("none")}
                    />
                  </motion.div>
                )}
                {activeAction === "clock-in" && (
                  <motion.div
                    key="face-scanner"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-white/40">
                        <ScanFace size={16} />
                        <span className="text-xs font-bold uppercase tracking-widest">
                          Face Verification
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveAction("none")}
                        className="text-[10px] text-white/20 hover:text-white uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                    </div>
                    <BiometricScanner
                      type="face"
                      isVerifying={isVerifying}
                      onVerify={(success) => {
                        handleAttendance("clock-in", success);
                        if (success) setActiveAction("none");
                      }}
                    />
                  </motion.div>
                )}

                {activeAction === "clock-out" && (
                  <motion.div
                    key="fingerprint-scanner"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-white/40">
                        <Fingerprint size={16} />
                        <span className="text-xs font-bold uppercase tracking-widest">
                          Fingerprint Verification
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveAction("none")}
                        className="text-[10px] text-white/20 hover:text-white uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                    </div>
                    <BiometricScanner
                      type="fingerprint"
                      isVerifying={isVerifying}
                      onVerify={(success) => {
                        handleAttendance("clock-out", success);
                        if (success) setActiveAction("none");
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <AttendanceHistory records={attendanceRecords} />
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">
                Profile Settings
              </h3>
              <div className="space-y-4">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ScanFace size={20} className="text-white/40" />
                    <span className="text-sm font-medium">
                      Face ID Registered
                    </span>
                  </div>
                  <div className="w-10 h-6 bg-emerald-500 rounded-full relative">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                  </div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Fingerprint size={20} className="text-white/40" />
                    <span className="text-sm font-medium">
                      Fingerprint Registered
                    </span>
                  </div>
                  <div className="w-10 h-6 bg-emerald-500 rounded-full relative">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "admin" && profile?.role === "admin" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <AdminPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#050505]/80 backdrop-blur-xl border-t border-white/5 pb-safe">
        <div className="max-w-lg mx-auto px-6 h-20 flex items-center justify-around">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-1 transition-colors ${activeTab === "dashboard" ? "text-emerald-400" : "text-white/40"}`}
          >
            <LayoutDashboard size={24} />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              Scan
            </span>
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex flex-col items-center gap-1 transition-colors ${activeTab === "history" ? "text-emerald-400" : "text-white/40"}`}
          >
            <History size={24} />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              History
            </span>
          </button>

          {profile?.role === "admin" && (
            <button
              onClick={() => setActiveTab("admin")}
              className={`flex flex-col items-center gap-1 transition-colors ${activeTab === "admin" ? "text-emerald-400" : "text-white/40"}`}
            >
              <Building2 size={24} />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                Admin
              </span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex flex-col items-center gap-1 transition-colors ${activeTab === "settings" ? "text-emerald-400" : "text-white/40"}`}
          >
            <Settings size={24} />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              Settings
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
