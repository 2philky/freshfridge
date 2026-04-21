import { enrichFoodItem } from '@/lib/foodCatalog';
import { db, hasFirebase } from '@/lib/firebase';
import {
  collection, doc, getDocs, addDoc, deleteDoc, updateDoc,
  getDoc, setDoc, query, where, serverTimestamp,
} from 'firebase/firestore';

// --- Module-level auth state (set by AuthProvider) ---
let _userId = null;
let _userName = null;
let _familyId = null;

export function configureStore({ userId, userName, familyId }) {
  _userId = userId;
  _userName = userName;
  _familyId = familyId;
}

function isFirestoreMode() {
  return hasFirebase && !!_familyId && !!_userId;
}

// --- localStorage helpers (fallback / demo mode) ---
const STORAGE_KEYS = {
  fridge: 'fridge_items',
  family: 'family_members',
  user: 'app_user',
};

const defaultUser = {
  id: 'user-1',
  full_name: 'Philip',
  email: 'philip@example.com',
};

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const defaultFridgeItems = [
  { id: 'item-1', name: 'Milk', quantity: 1, unit: 'L', category: 'dairy', expiry_date: addDays(3) },
  { id: 'item-2', name: 'Apples', quantity: 6, unit: 'pieces', category: 'fruits', expiry_date: addDays(5) },
  { id: 'item-3', name: 'Chicken Breast', quantity: 2, unit: 'packs', category: 'meat', expiry_date: addDays(1) },
  { id: 'item-4', name: 'Broccoli', quantity: 1, unit: 'pieces', category: 'vegetables', expiry_date: addDays(4) },
  { id: 'item-5', name: 'Orange Juice', quantity: 2, unit: 'L', category: 'beverages', expiry_date: addDays(10) },
  { id: 'item-6', name: 'Frozen Pizza', quantity: 1, unit: 'pieces', category: 'frozen', expiry_date: addDays(20) },
].map(enrichFoodItem);

const defaultFamilyMembers = [
  { id: 'member-1', name: 'Philip', email: 'philip@example.com', role: 'admin' },
  { id: 'member-2', name: 'Mom', email: 'mom@example.com', role: 'member' },
];

function readJson(key, fallback) {
  const existing = localStorage.getItem(key);
  if (!existing) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
  try {
    return JSON.parse(existing);
  } catch {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function withLatency(value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), 100));
}

// --- Firestore fridge items ---
function firestoreFridgeItems() {
  const colRef = collection(db, 'families', _familyId, 'fridgeItems');

  return {
    async list() {
      const snap = await getDocs(colRef);
      return snap.docs.map((d) => enrichFoodItem({ id: d.id, ...d.data() }));
    },
    async create(data) {
      const itemData = {
        ...data,
        addedBy: { uid: _userId, name: _userName },
        claimedBy: null,
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(colRef, itemData);
      return enrichFoodItem({ id: ref.id, ...itemData });
    },
    async delete(id) {
      await deleteDoc(doc(db, 'families', _familyId, 'fridgeItems', id));
      return { success: true };
    },
    async update(id, data) {
      await updateDoc(doc(db, 'families', _familyId, 'fridgeItems', id), data);
      return { success: true };
    },
    async claim(id) {
      await updateDoc(doc(db, 'families', _familyId, 'fridgeItems', id), {
        claimedBy: { uid: _userId, name: _userName },
      });
      return { success: true };
    },
    async unclaim(id) {
      await updateDoc(doc(db, 'families', _familyId, 'fridgeItems', id), {
        claimedBy: null,
      });
      return { success: true };
    },
    async clear() {
      const snap = await getDocs(colRef);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      return { success: true };
    },
  };
}

// --- localStorage fridge items (fallback) ---
function localFridgeItems() {
  const key = STORAGE_KEYS.fridge;
  return {
    async list() {
      const items = readJson(key, defaultFridgeItems).map(enrichFoodItem);
      writeJson(key, items);
      return withLatency(items);
    },
    async create(data) {
      const items = readJson(key, defaultFridgeItems);
      const nextItem = enrichFoodItem({ id: crypto.randomUUID(), ...data });
      const nextItems = [nextItem, ...items];
      writeJson(key, nextItems);
      return withLatency(nextItem);
    },
    async delete(id) {
      const items = readJson(key, defaultFridgeItems);
      writeJson(key, items.filter((item) => item.id !== id));
      return withLatency({ success: true });
    },
    async update(id, data) {
      const items = readJson(key, defaultFridgeItems);
      writeJson(key, items.map((item) => (item.id === id ? { ...item, ...data } : item)));
      return withLatency({ success: true });
    },
    async claim() { return withLatency({ success: true }); },
    async unclaim() { return withLatency({ success: true }); },
    async clear() {
      writeJson(key, []);
      return withLatency({ success: true });
    },
  };
}

// --- Family Firestore operations ---
function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export const familyOps = {
  async create(name) {
    if (!_userId) throw new Error('Must be signed in');
    const inviteCode = generateInviteCode();
    const familyData = {
      name,
      inviteCode,
      createdBy: _userId,
      members: {
        [_userId]: {
          name: _userName,
          role: 'admin',
          joinedAt: new Date().toISOString(),
        },
      },
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'families'), familyData);
    await updateDoc(doc(db, 'users', _userId), { familyId: ref.id });
    _familyId = ref.id;
    return { id: ref.id, ...familyData };
  },

  async get() {
    if (!_familyId) return null;
    const snap = await getDoc(doc(db, 'families', _familyId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  },

  async findByCode(code) {
    const q = query(collection(db, 'families'), where('inviteCode', '==', code.toUpperCase()));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  },

  async join(familyId) {
    if (!_userId) throw new Error('Must be signed in');
    const famRef = doc(db, 'families', familyId);
    const snap = await getDoc(famRef);
    if (!snap.exists()) throw new Error('Family not found');

    const data = snap.data();
    const updatedMembers = {
      ...data.members,
      [_userId]: {
        name: _userName,
        role: 'member',
        joinedAt: new Date().toISOString(),
      },
    };
    await updateDoc(famRef, { members: updatedMembers });
    await updateDoc(doc(db, 'users', _userId), { familyId });
    _familyId = familyId;
    return { id: familyId, ...data, members: updatedMembers };
  },

  async leave() {
    if (!_familyId || !_userId) return;
    const famRef = doc(db, 'families', _familyId);
    const snap = await getDoc(famRef);
    if (!snap.exists()) return;

    const data = snap.data();
    const updatedMembers = { ...data.members };
    delete updatedMembers[_userId];

    if (Object.keys(updatedMembers).length === 0) {
      await deleteDoc(famRef);
    } else {
      await updateDoc(famRef, { members: updatedMembers });
    }

    await updateDoc(doc(db, 'users', _userId), { familyId: null });
    _familyId = null;
  },

  async updateName(name) {
    if (!_familyId) return;
    await updateDoc(doc(db, 'families', _familyId), { name });
  },

  async removeMember(memberUid) {
    if (!_familyId) return;
    const famRef = doc(db, 'families', _familyId);
    const snap = await getDoc(famRef);
    if (!snap.exists()) return;

    const data = snap.data();
    const updatedMembers = { ...data.members };
    delete updatedMembers[memberUid];
    await updateDoc(famRef, { members: updatedMembers });
    await updateDoc(doc(db, 'users', memberUid), { familyId: null });
  },

  async migrateLocalItems() {
    if (!_familyId) return;
    const localItems = readJson(STORAGE_KEYS.fridge, []);
    if (!localItems.length) return;

    const colRef = collection(db, 'families', _familyId, 'fridgeItems');
    for (const item of localItems) {
      const { id, ...rest } = item;
      await addDoc(colRef, {
        ...rest,
        addedBy: { uid: _userId, name: _userName },
        claimedBy: null,
        createdAt: serverTimestamp(),
      });
    }
    writeJson(STORAGE_KEYS.fridge, []);
  },
};

// --- Unified store interface ---
export const store = {
  auth: {
    async me() {
      if (hasFirebase && _userId) {
        const snap = await getDoc(doc(db, 'users', _userId));
        if (snap.exists()) {
          const data = snap.data();
          return {
            id: _userId,
            full_name: data.displayName,
            email: data.email,
            photoURL: data.photoURL,
            familyId: data.familyId,
            foodWaste: data.foodWaste || 0,
          };
        }
      }
      return withLatency(readJson(STORAGE_KEYS.user, defaultUser));
    },
    logout() {
      alert('Local demo — sign in with Firebase for full features');
    },
  },
  entities: {
    get FridgeItem() {
      return isFirestoreMode() ? firestoreFridgeItems() : localFridgeItems();
    },
    FamilyMember: {
      async list() {
        if (isFirestoreMode()) {
          const family = await familyOps.get();
          if (!family) return [];
          return Object.entries(family.members).map(([uid, m]) => ({
            id: uid,
            name: m.name,
            email: m.email || '',
            role: m.role,
          }));
        }
        return withLatency(readJson(STORAGE_KEYS.family, defaultFamilyMembers));
      },
      async create(data) {
        const items = readJson(STORAGE_KEYS.family, defaultFamilyMembers);
        const nextItem = { id: crypto.randomUUID(), ...data };
        writeJson(STORAGE_KEYS.family, [nextItem, ...items]);
        return withLatency(nextItem);
      },
      async delete(id) {
        const items = readJson(STORAGE_KEYS.family, defaultFamilyMembers);
        writeJson(STORAGE_KEYS.family, items.filter((item) => item.id !== id));
        return withLatency({ success: true });
      },
    },
  },
};
