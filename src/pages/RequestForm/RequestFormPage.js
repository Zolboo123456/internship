import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { auth, database } from "../../firebase/Firebase";
import { Header } from "../home/header/Header";
import "./RequestFormPage.css";

const CATEGORIES = [
  { value: "leave", label: "Чөлөө", limit: 4, unit: "hour" },
  { value: "paid", label: "Цалинтай чөлөө", limit: 4, unit: "day" },
  { value: "remote", label: "Зайнаас ажиллах", limit: 3, unit: "day" },
];

const APPROVERS = [
  { id: "bat-orgil", name: "М.Бат-Оргил" },
  { id: "tuguldur", name: "Н.Төгөлдөр" },
  { id: "ganbat", name: "М.Ганбат" },
  { id: "lkhagvasuren", name: "О.Лхагвасүрэн" },
  { id: "mishel", name: "С.Мишээл" },
];

const pad = (n) => String(n).padStart(2, "0");

const TIME_OPTIONS = Array.from({ length: 23 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
});

const toDate = (value) => {
  if (!value) return new Date();
  if (typeof value.toDate === "function") return value.toDate();
  return new Date(value);
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const daysBetween = (start, end) =>
  Math.floor((startOfDay(end) - startOfDay(start)) / 86400000) + 1;

const calcAmount = (category, durationType, start, end) => {
  if (durationType === "hour") {
    const hours = Math.max(0, (end - start) / 3600000);
    return category.unit === "hour" ? hours : hours / 8;
  }
  const days = Math.max(1, daysBetween(start, end));
  return category.unit === "hour" ? days * 8 : days;
};

const getUsed = (request) => {
  const category = CATEGORIES.find((c) => c.value === request.requestType);
  if (!category) return 0;
  return calcAmount(
    category,
    request.durationType,
    toDate(request.startTime),
    toDate(request.endTime),
  );
};

const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const SendIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 2L11 13" />
    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
  </svg>
);

const SearchIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
);

const CheckIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const ChevronIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const EnvelopeIcon = () => (
  <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
    <path
      d="M8 26l24-16 24 16v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V26z"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M8 26l24 16 24-16"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="18" r="9" fill="#2fb36d" />
    <path
      d="M27.5 18l3.2 3.2 5.8-6"
      stroke="#fff"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RequestFormPage = () => {
  const navigate = useNavigate();
  const approverRef = useRef(null);

  const [category, setCategory] = useState("");
  const [durationType, setDurationType] = useState("hour");
  const [date, setDate] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDateValue, setToDateValue] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:00");
  const [approver, setApprover] = useState(null);
  const [approverOpen, setApproverOpen] = useState(false);
  const [approverSearch, setApproverSearch] = useState("");
  const [reason, setReason] = useState("");
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const selectedCategory = CATEGORIES.find((c) => c.value === category);
  const isHourly = durationType === "hour";

  const showDuration = Boolean(category);
  const showDateStep = showDuration && Boolean(durationType);
  const showTimes = isHourly && Boolean(date);
  const showToDate = showDateStep && !isHourly && Boolean(fromDate);

  const datesValid = isHourly
    ? Boolean(date && startTime && endTime)
    : Boolean(fromDate && toDateValue);

  const showApprover = showDateStep && datesValid;
  const showReason = showApprover && Boolean(approver);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setRequests([]);
        return;
      }

      try {
        const q = query(
          collection(database, "requests"),
          where("userId", "==", user.uid),
        );
        const snapshot = await getDocs(q);
        setRequests(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (approverRef.current && !approverRef.current.contains(e.target)) {
        setApproverOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => navigate("/"), 2500);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const remaining = useMemo(() => {
    if (!selectedCategory) return null;
    const used = requests
      .filter((r) => r.requestType === category && r.status !== "rejected")
      .reduce((sum, r) => sum + getUsed(r), 0);
    return Math.max(0, selectedCategory.limit - used);
  }, [requests, category, selectedCategory]);

  const unitLabel = selectedCategory?.unit === "hour" ? "цаг" : "хоног";

  const filteredApprovers = APPROVERS.filter((a) =>
    a.name.toLowerCase().includes(approverSearch.trim().toLowerCase()),
  );

  const isValid = Boolean(
    category &&
    showDateStep &&
    datesValid &&
    approver &&
    reason.trim().length > 0,
  );

  const resetFields = () => {
    setDurationType("hour");
    setDate("");
    setFromDate("");
    setToDateValue("");
    setStartTime("08:00");
    setEndTime("09:00");
    setApprover(null);
    setApproverSearch("");
    setReason("");
    setError("");
  };

  const handleCategoryChange = (e) => {
    resetFields();
    setCategory(e.target.value);
  };

  const handleDurationChange = (value) => {
    setDurationType(value);
    setDate("");
    setFromDate("");
    setToDateValue("");
    setStartTime("08:00");
    setEndTime("09:00");
    setApprover(null);
    setReason("");
    setError("");
  };

  const handleFromDateChange = (e) => {
    const value = e.target.value;
    setFromDate(value);
    if (toDateValue && toDateValue < value) setToDateValue("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValid) return;

    const user = auth.currentUser;
    if (!user) {
      setError("Эхлээд нэвтэрнэ үү.");
      return;
    }

    let start;
    let end;

    if (isHourly) {
      start = new Date(`${date}T${startTime}`);
      end = new Date(`${date}T${endTime}`);

      if (end <= start) {
        setError("Дуусах цаг эхлэх цагаас хойш байх ёстой.");
        return;
      }
    } else {
      start = new Date(`${fromDate}T00:00`);
      end = new Date(`${toDateValue}T23:59`);

      if (end < start) {
        setError("Дуусах огноо эхлэх огнооноос хойш байх ёстой.");
        return;
      }
    }

    const amount = calcAmount(selectedCategory, durationType, start, end);

    if (amount > remaining) {
      setError("Боломжит хугацаа хүрэлцэхгүй байна.");
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(database, "requests"), {
        userId: user.uid,
        requestType: category,
        durationType,
        startTime: start,
        endTime: end,
        approverId: approver.id,
        approverName: approver.name,
        reason: reason.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSuccess(true);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="request-form-page">
      <Header />

      <main className="request-form-content">
        <form className="request-form" onSubmit={handleSubmit}>
          <h2 className="request-form-title">Чөлөөний хүсэлт</h2>
          <p className="request-form-subtitle">
            Ажлын цагаар оффис дээр байх боломжгүй болсон аль ч тохиолдолд тус
            формыг заавал бөглөнө.
          </p>

          <label htmlFor="category">
            Ангилал<span className="required">*</span>
          </label>
          <div className="select-wrapper">
            <select
              id="category"
              value={category}
              onChange={handleCategoryChange}
            >
              <option value="" disabled>
                Сонгоно уу
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <p className="request-form-balance">
            Боломжит хугацаа:{" "}
            <strong>
              {selectedCategory
                ? `${Math.round(remaining * 100) / 100} ${unitLabel}`
                : "- хоног"}
            </strong>
          </p>

          {showDuration && (
            <fieldset className="request-form-fieldset">
              <legend>
                Төрөл<span className="required">*</span>
              </legend>
              <p className="request-form-hint">
                Хэрэв та ажлын 1 өдөрт багтаан 8 цагаас доош чөлөө авах бол{" "}
                <strong>цагаар</strong>, 8 цагаас илүү бол{" "}
                <strong>өдрөөр</strong> гэдгийг сонгоно уу.
              </p>

              <div className="request-form-radios">
                <label className="radio">
                  <input
                    type="radio"
                    name="durationType"
                    value="hour"
                    checked={durationType === "hour"}
                    onChange={() => handleDurationChange("hour")}
                  />
                  <span>Цагаар</span>
                </label>

                <label className="radio">
                  <input
                    type="radio"
                    name="durationType"
                    value="day"
                    checked={durationType === "day"}
                    onChange={() => handleDurationChange("day")}
                  />
                  <span>Өдрөөр</span>
                </label>
              </div>
            </fieldset>
          )}

          {showDateStep && isHourly && (
            <>
              <label htmlFor="date">
                Чөлөө авах өдөр<span className="required">*</span>
              </label>
              <input
                id="date"
                type="date"
                min={todayString()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </>
          )}

          {showTimes && (
            <div className="request-form-row">
              <div className="request-form-field">
                <label htmlFor="startTime">
                  Эхлэх цаг<span className="required">*</span>
                </label>
                <select
                  id="startTime"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="request-form-field">
                <label htmlFor="endTime">
                  Дуусах цаг<span className="required">*</span>
                </label>
                <select
                  id="endTime"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {showDateStep && !isHourly && (
            <>
              <label htmlFor="fromDate">
                Эхлэх өдөр<span className="required">*</span>
              </label>
              <input
                id="fromDate"
                type="date"
                min={todayString()}
                value={fromDate}
                onChange={handleFromDateChange}
              />
            </>
          )}

          {showToDate && (
            <>
              <label htmlFor="toDate">
                Дуусах өдөр<span className="required">*</span>
              </label>
              <input
                id="toDate"
                type="date"
                min={fromDate}
                value={toDateValue}
                onChange={(e) => setToDateValue(e.target.value)}
              />
            </>
          )}

          {showApprover && (
            <>
              <label>
                Хэнээр хүсэлтээ батлуулах аа сонгоно уу
                <span className="required">*</span>
              </label>
              <div className="approver" ref={approverRef}>
                <button
                  className="approver-trigger"
                  type="button"
                  onClick={() => setApproverOpen((prev) => !prev)}
                  aria-expanded={approverOpen}
                >
                  {approver ? (
                    <span className="approver-chip">{approver.name}</span>
                  ) : (
                    <span className="approver-placeholder">Ажилтан сонгох</span>
                  )}
                  <ChevronIcon />
                </button>

                {approverOpen && (
                  <div className="approver-menu">
                    <div className="approver-search">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search option..."
                        value={approverSearch}
                        onChange={(e) => setApproverSearch(e.target.value)}
                        autoFocus
                      />
                    </div>

                    <ul className="approver-list">
                      {filteredApprovers.map((a) => (
                        <li key={a.id}>
                          <button
                            className={`approver-option ${
                              approver?.id === a.id ? "selected" : ""
                            }`}
                            type="button"
                            onClick={() => {
                              setApprover(a);
                              setApproverOpen(false);
                              setApproverSearch("");
                            }}
                          >
                            <span>{a.name}</span>
                            {approver?.id === a.id && <CheckIcon />}
                          </button>
                        </li>
                      ))}

                      {filteredApprovers.length === 0 && (
                        <li className="approver-empty">Илэрц олдсонгүй</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}

          {showReason && (
            <>
              <label htmlFor="reason">
                Чөлөө авах шалтгаан<span className="required">*</span>
              </label>
              <textarea
                id="reason"
                rows={4}
                placeholder="Шалтгаанаа тайлбарлаж бичнэ үү."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </>
          )}

          {error && <p className="request-form-error">{error}</p>}

          <div className="request-form-actions">
            <button
              className="request-form-submit"
              type="submit"
              disabled={!isValid || loading}
            >
              <SendIcon />
              <span>{loading ? "Түр хүлээнэ үү..." : "Хүсэлт илгээх"}</span>
            </button>
          </div>
        </form>
      </main>

      <footer className="request-form-footer">©2024 Copyright</footer>

      {success && (
        <div className="success-overlay" onClick={() => navigate("/")}>
          <div className="success-modal" onClick={(e) => e.stopPropagation()}>
            <EnvelopeIcon />
            <h3>Амжилттай илгээгдлээ</h3>
            <p>
              Таны хүсэлтийг ахлах ажилтан танилцсаны дараа хариуг танд Teams
              Chat-аар мэдэгдэх болно.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
