import {
  collection, getDocs, doc, addDoc, updateDoc, deleteDoc,
  writeBatch, serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const col = collection(db, "questions");
const KEY = "dsa-questions-cache";
const TTL = 60 * 60 * 1000; // reuse cached list for 1 hour to save Firestore reads
const BATCH_LIMIT = 450; // stay safely below Firestore's 500-write batch limit

export const clearQuestionsCache = () => {
  try { localStorage.removeItem(KEY); } catch {}
};

const clearCache = clearQuestionsCache;

const hasNestedArray = (arr) =>
  Array.isArray(arr) && arr.some((item) => Array.isArray(item) || (item && typeof item === "object" && containsNestedArray(item)));

function containsNestedArray(val) {
  if (Array.isArray(val)) return hasNestedArray(val);
  if (val && typeof val === "object") return Object.values(val).some(containsNestedArray);
  return false;
}

// Firestore rejects nested arrays (e.g. 2D matrices/graphs) and undefined fields.
export function encodeForFirestore(val) {
  if (Array.isArray(val)) {
    if (hasNestedArray(val)) return { __json: JSON.stringify(val) };
    return val.map(encodeForFirestore);
  }
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) out[k] = encodeForFirestore(v);
    }
    return out;
  }
  return val;
}

export function decodeFromFirestore(val) {
  if (Array.isArray(val)) return val.map(decodeFromFirestore);
  if (val && typeof val === "object") {
    if (typeof val.__json === "string" && Object.keys(val).length === 1) {
      try {
        return JSON.parse(val.__json);
      } catch {
        return val.__json;
      }
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = decodeFromFirestore(v);
    }
    return out;
  }
  return val;
}

async function commitInBatches(items, apply) {
  for (let i = 0; i < items.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    items.slice(i, i + BATCH_LIMIT).forEach((item) => apply(batch, item));
    await batch.commit();
  }
}

function toMillis(ts) {
  if (typeof ts === "number" && Number.isFinite(ts)) return ts;
  if (ts && typeof ts.toMillis === "function") return ts.toMillis();
  if (ts && typeof ts.seconds === "number") return ts.seconds * 1000;
  return 0;
}

export async function listQuestions(force = false) {
  if (!force) {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (c && Date.now() - c.t < TTL) return c.data;
    } catch {}
  }
  const data = (await getDocs(col)).docs.map((d) => {
    const { createdAt, ...rest } = d.data();
    return {
      id: d.id,
      createdAt: toMillis(createdAt),
      ...decodeFromFirestore(rest),
    };
  });
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), data })); } catch {}
  return data;
}

export async function createQuestion(q) {
  await addDoc(col, { ...encodeForFirestore(q), createdAt: serverTimestamp() });
  clearCache();
}

export async function updateQuestion(id, q) {
  await updateDoc(doc(db, "questions", id), encodeForFirestore(q));
  clearCache();
}

export async function reorderQuestions(updates) {
  if (!Array.isArray(updates) || !updates.length) return;
  await commitInBatches(updates, (batch, { id, order }) => {
    batch.update(doc(db, "questions", id), { order });
  });
  for (const { id, order } of updates) {
    patchQuestionsCache(id, { order });
  }
}

function patchQuestionsCache(id, patch) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.data)) {
      raw.data = raw.data.map((q) => (q.id === id ? { ...q, ...patch } : q));
      localStorage.setItem(KEY, JSON.stringify(raw));
    }
  } catch {}
}

export async function setQuestionRevised(id, revised) {
  const next = Boolean(revised);
  await updateDoc(doc(db, "questions", id), {
    revised: next,
    revisedAt: next ? serverTimestamp() : null,
  });
  patchQuestionsCache(id, { revised: next });
}

export async function deleteQuestion(id) {
  await deleteDoc(doc(db, "questions", id));
  clearCache();
}

// Import sample questions (admin only).
export async function seedQuestions(list) {
  await commitInBatches(list, (batch, q) => {
    batch.set(doc(col), { ...encodeForFirestore(q), createdAt: serverTimestamp() });
  });
  clearCache();
}

// Delete all questions in the collection (admin only).
export async function deleteAllQuestions() {
  const snap = await getDocs(col);
  if (snap.empty) {
    clearCache();
    return 0;
  }
  await commitInBatches(snap.docs, (batch, d) => {
    batch.delete(d.ref);
  });
  clearCache();
  return snap.size;
}
