import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { database } from "../../../firebase/Firebase";
import { useAuth } from "../../../context";
import {
  getRemaining,
  getRequestType,
  getUsedAmount,
  pad,
  parseDateInput,
  startOfDay,
  toDate,
  unitLabel,
} from "../../../utils/requests";
import "./MyRequests.css";

const BALANCE_ORDER = ["remote", "paid", "leave"];

const STATUS = {
  pending: { label: "Хүлээгдэж байна", className: "status-pending" },
  approved: { label: "Баталгаажсан", className: "status-approved" },
  rejected: { label: "Татгалзсан", className: "status-rejected" },
};

const formatFullDate = (d) =>
  `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;

const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const getDayLabel = (date) => {
  const today = startOfDay(new Date());
  const diff = Math.round((today - startOfDay(date)) / 86400000);
  if (diff === 0) return "Өнөөдөр";
  if (diff === 1) return "Өчигдөр";
  return "";
};

export const MyRequests = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDateValue, setToDateValue] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const q = query(
          collection(database, "requests"),
          where("userId", "==", user.uid),
        );
        const snapshot = await getDocs(q);

        const list = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt));

        if (!cancelled) setRequests(list);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Хүсэлтүүдийг ачаалж чадсангүй.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const balances = useMemo(
    () =>
      BALANCE_ORDER.map((key) => {
        const type = getRequestType(key);
        return {
          key,
          name: type.label,
          remaining: getRemaining(requests, key),
          unit: unitLabel(type.unit),
        };
      }),
    [requests],
  );

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const start = startOfDay(toDate(r.startTime));
      if (fromDate && start < parseDateInput(fromDate)) return false;
      if (toDateValue && start > parseDateInput(toDateValue))
        return false;
      return true;
    });
  }, [requests, fromDate, toDateValue]);

  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((r) => {
      const created = toDate(r.createdAt);
      const key = formatFullDate(created);
      if (!map.has(key)) map.set(key, { date: created, items: [] });
      map.get(key).items.push(r);
    });
    return Array.from(map.values());
  }, [filtered]);

  return (
    <div className="my-requests">
      <section className="balance-cards">
        {balances.map((b) => (
          <div className="balance-card" key={b.key}>
            <p className="balance-card-title">{b.name}</p>
            <p className="balance-card-value">
              {b.remaining} {b.unit}
            </p>
            <p className="balance-card-sub">{b.unit} боломжтой байна.</p>
          </div>
        ))}
      </section>

      <h2 className="requests-title">Миний явуулсан хүсэлтүүд:</h2>

      <div className="requests-toolbar">
        <div className="date-filter">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
          />
          <span className="date-filter-separator">-</span>
          <input
            type="date"
            value={toDateValue}
            onChange={(e) => setToDateValue(e.target.value)}
            aria-label="To date"
          />
        </div>

        <button
          className="request-button"
          type="button"
          onClick={() => navigate("/request-form")}
        >
          + Чөлөө хүсэх
        </button>
      </div>

      {loading && <p className="requests-message">Ачаалж байна...</p>}

      {!loading && error && (
        <p className="requests-message requests-error">{error}</p>
      )}

      {!loading && !error && groups.length === 0 && (
        <div className="requests-empty">
          <p className="requests-empty-title">Чөлөөний хүсэлт байхгүй байна.</p>
          <p className="requests-empty-sub">
            Чөлөөний хүсэлтээ үүсгэхээр энд харагдана.
          </p>
        </div>
      )}

      {!loading &&
        !error &&
        groups.map((group) => {
          const label = getDayLabel(group.date);
          return (
            <section className="request-group" key={formatFullDate(group.date)}>
              <h3 className="request-group-date">
                {pad(group.date.getMonth() + 1)}/{pad(group.date.getDate())}
                {label && <span className="request-group-label">{label}</span>}
              </h3>

              {group.items.map((r) => {
                const type = getRequestType(r.requestType);
                const status = STATUS[r.status] || STATUS.pending;
                const start = toDate(r.startTime);
                const end = toDate(r.endTime);
                const amount = getUsedAmount(r);
                const isHour = r.durationType === "hour";

                return (
                  <article className="request-item" key={r.id}>
                    <div className="request-item-top">
                      <span className="request-item-name">
                        {type?.label || r.requestType} ({amount}{" "}
                        {unitLabel(type?.unit)})
                      </span>
                      <span className={`status-badge ${status.className}`}>
                        {status.label}
                      </span>
                    </div>

                    <p className="request-item-date">
                      {formatFullDate(start)}
                      {isHour && ` (${formatTime(start)} - ${formatTime(end)})`}
                    </p>
                  </article>
                );
              })}
            </section>
          );
        })}
    </div>
  );
};
