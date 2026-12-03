import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flag,
  Home,
  MessageSquare,
  Package,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import {
  compressImageFileToDataUrl,
  createFirebaseConversation,
  createFirebaseItem,
  ensureFirebaseUserProfile,
  formatTimestampRelative,
  isSafeImageUrl,
  markFirebaseItemHeldBySecurity,
  markFirebaseItemReturned,
  resolveFirebaseReport,
  sendFirebaseMessage,
  signInWithGoogleFirebase,
  signOutFirebase,
  submitFirebaseReport,
  subscribeToAuth,
  subscribeToFirebaseConversations,
  subscribeToFirebaseItems,
  subscribeToFirebaseMessages,
  subscribeToFirebaseReports,
  toRoleLabel,
  updateFirebaseUserProfile,
  type FbConversation,
} from './lib/firebase';

type UserRole = 'student' | 'faculty' | 'security';
type ScreenId =
  | 'splash'
  | 'login'
  | 'otp'
  | 'setup'
  | 'feed'
  | 'search'
  | 'post'
  | 'detail'
  | 'inbox'
  | 'chat'
  | 'profile'
  | 'security';

interface CampusItem {
  id: string;
  type: 'lost' | 'found';
  status: 'active' | 'returned' | 'archived';
  title: string;
  category: string;
  building: string;
  spot: string;
  timeAgo: string;
  description: string;
  photo: string;
  posterId: string;
  posterName: string;
  posterRole: string;
  verificationQuestion: string;
  heldBySecurity: boolean;
  securityRef: string;
}

interface ChatMessage {
  id: string;
  from: 'me' | 'them';
  text: string;
  time: string;
}

interface ChatThread {
  id: string;
  itemId: string;
  peerName: string;
  peerRole: string;
  verificationQuestion: string;
  verificationAnswer: string;
  unread: number;
  messages: ChatMessage[];
}

interface ModerationReport {
  id: string;
  itemId: string;
  reason: string;
  reporterName: string;
  timeAgo: string;
  status: 'pending' | 'dismissed' | 'archived';
}

const SAMPLE_IMAGES = [
  '/src/assets/images/item_headphones_1796280795542.jpg',
  '/src/assets/images/item_waterbottle_1796280796293.jpg',
  '/src/assets/images/item_keys_lanyard_1796280795360.jpg',
  '/src/assets/images/item_backpack_1796280796053.jpg',
];

const CATEGORIES = [
  'Electronics',
  'Keys & IDs',
  'Bags & Clothing',
  'Books & Notes',
  'Accessories',
  'Other',
];

const BUILDINGS = [
  'CSIT Department',
  'Electrical Department',
  'Cafeteria',
  'Mechanical Department',
  'UET Mosque',
  'Parking',
  'Civil Department',
  'Computer System Department',
  'CMS',
];

const INITIAL_ITEMS: CampusItem[] = [
  {
    id: 'item_1',
    type: 'found',
    status: 'active',
    title: 'Matte Black Wireless Headphones',
    category: 'Electronics',
    building: 'CSIT Department',
    spot: '2nd floor study table near south windows',
    timeAgo: '24m ago',
    description:
      'Found resting beside a blue spiral notebook after the 2 PM rush. Left untouched for 20 minutes before picking up for safekeeping.',
    photo: SAMPLE_IMAGES[0],
    posterId: 'u_alex',
    posterName: 'Alex Rivera',
    posterRole: 'Student',
    verificationQuestion:
      'What course name is written on the notebook sitting next to it?',
    heldBySecurity: false,
    securityRef: '',
  },
  {
    id: 'item_2',
    type: 'found',
    status: 'active',
    title: 'Navy Keys & Campus Lanyard (Room G104)',
    category: 'Keys & IDs',
    building: 'Parking',
    spot: 'Found near main bike & car parking walkway, handed to Security Desk',
    timeAgo: '1h ago',
    description:
      'Set of brass and silver keys with a small black bottle opener and brass tag. Locked safely at the Campus Security front counter.',
    photo: SAMPLE_IMAGES[2],
    posterId: 'u_ramirez',
    posterName: 'Officer Ramirez',
    posterRole: 'Campus Security',
    verificationQuestion:
      'What university name is printed along the navy lanyard strap?',
    heldBySecurity: true,
    securityRef: 'SEC-1048',
  },
  {
    id: 'item_3',
    type: 'lost',
    status: 'active',
    title: 'Navy Insulated Water Bottle (Mountain Sticker)',
    category: 'Accessories',
    building: 'Electrical Department',
    spot: 'Lecture Room 204, front row desk',
    timeAgo: '3h ago',
    description:
      'Left behind after afternoon lecture. Has a small white geometric mountain sticker near the base.',
    photo: SAMPLE_IMAGES[1],
    posterId: 'u_maya',
    posterName: 'Maya Chen',
    posterRole: 'Student',
    verificationQuestion: '',
    heldBySecurity: false,
    securityRef: '',
  },
  {
    id: 'item_4',
    type: 'found',
    status: 'active',
    title: 'Olive Canvas Commuter Backpack',
    category: 'Bags & Clothing',
    building: 'Cafeteria',
    spot: 'Seating area near espresso counter',
    timeAgo: '5h ago',
    description:
      'Olive waxed canvas backpack with brown leather straps. Handed to Dr. Patel near the Cafeteria faculty table.',
    photo: SAMPLE_IMAGES[3],
    posterId: 'u_patel',
    posterName: 'Dr. Priya Patel',
    posterRole: 'Faculty',
    verificationQuestion: 'Name one item inside the zippered front pocket.',
    heldBySecurity: false,
    securityRef: '',
  },
  {
    id: 'item_5',
    type: 'lost',
    status: 'returned',
    title: 'TI-84 Plus CE Graphing Calculator',
    category: 'Electronics',
    building: 'Mechanical Department',
    spot: 'Room 112 lab bench',
    timeAgo: '2d ago',
    description:
      'Black protective slide cover with initials carved lightly on back.',
    photo: '',
    posterId: 'u_maya',
    posterName: 'Maya Chen',
    posterRole: 'Student',
    verificationQuestion: '',
    heldBySecurity: false,
    securityRef: '',
  },
];

const INITIAL_CHATS: ChatThread[] = [
  {
    id: 'chat_1',
    itemId: 'item_1',
    peerName: 'Alex Rivera',
    peerRole: 'Student',
    verificationQuestion:
      'What course name is written on the notebook sitting next to it?',
    verificationAnswer:
      'BIOL 101 Notes — my roommate was studying next to me.',
    unread: 1,
    messages: [
      {
        id: 'm1',
        from: 'them',
        text: 'Thanks for answering! That matches the BIOL 101 notebook right next to them.',
        time: '2:18 PM',
      },
      {
        id: 'm2',
        from: 'me',
        text: 'Awesome, thank you so much! Where works best to pick them up?',
        time: '2:20 PM',
      },
      {
        id: 'm3',
        from: 'them',
        text: 'I am outside the CSIT Department office for the next 30 minutes.',
        time: '2:21 PM',
      },
    ],
  },
];

function roleLabel(role: UserRole): string {
  if (role === 'security') return 'Campus Security';
  if (role === 'faculty') return 'Faculty';
  return 'Student';
}

function ItemThumb({ src, alt, size = 84 }: { src: string; alt: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-[#E8EDF5] text-[#1B2A4A] flex items-center justify-center overflow-hidden shrink-0"
    >
      {src && isSafeImageUrl(src) && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Package className="w-6 h-6" />
      )}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('feed');
  const [lastScreen, setLastScreen] = useState<ScreenId>('feed');
  const [role, setRole] = useState<UserRole>('student');
  const [userName, setUserName] = useState('Maya Chen');
  const [userEmail, setUserEmail] = useState('maya.chen@university.edu');
  const [userDept, setUserDept] = useState('Computer Science · 2027');

  const [items, setItems] = useState<CampusItem[]>(INITIAL_ITEMS);
  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  const [reports, setReports] = useState<ModerationReport[]>([
    {
      id: 'rep_1',
      itemId: 'item_4',
      reason: 'Wrong campus location',
      reporterName: 'Jordan Lee',
      timeAgo: '35m ago',
      status: 'pending',
    },
  ]);

  const [feedType, setFeedType] = useState<'all' | 'lost' | 'found'>('all');
  const [feedBuilding, setFeedBuilding] = useState('All');
  const [feedSecurityOnly, setFeedSecurityOnly] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'lost' | 'found'>('all');
  const [filterCat, setFilterCat] = useState('All');
  const [filterBldg, setFilterBldg] = useState('All');
  const [filterSecOnly, setFilterSecOnly] = useState(false);
  const [filterReturned, setFilterReturned] = useState(false);

  const [postType, setPostType] = useState<'lost' | 'found'>('found');
  const [postTitle, setPostTitle] = useState('');
  const [postCat, setPostCat] = useState('Electronics');
  const [postBldg, setPostBldg] = useState('CSIT Department');
  const [postSpot, setPostSpot] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postVerifyQ, setPostVerifyQ] = useState('');
  const [postPhoto, setPostPhoto] = useState('');
  const [postSampleIdx, setPostSampleIdx] = useState(0);
  const [postSecHeld, setPostSecHeld] = useState(false);

  const [selectedItemId, setSelectedItemId] = useState('item_1');
  const [selectedChatId, setSelectedChatId] = useState('chat_1');

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyAnswer, setVerifyAnswer] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Exposed ID / sensitive number');
  const [chatInput, setChatInput] = useState('');

  const [secTab, setSecTab] = useState<'dropoff' | 'queue' | 'inventory'>('dropoff');
  const [secTitle, setSecTitle] = useState('');
  const [secCat, setSecCat] = useState('Electronics');
  const [secFrom, setSecFrom] = useState('');
  const [secVq, setSecVq] = useState('');

  const [toast, setToast] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [fbConversations, setFbConversations] = useState<Record<string, FbConversation>>({});

  const userId =
    authUserId ??
    (role === 'security' ? 'u_ramirez' : role === 'faculty' ? 'u_patel' : 'u_maya');

  useEffect(() => {
    const unsub = subscribeToAuth(async (fbUser) => {
      if (!fbUser) {
        setAuthUserId(null);
        setIsFirebaseAdmin(false);
        setFbConversations({});
        setAuthReady(true);
        return;
      }
      try {
        const { profile, isNew } = await ensureFirebaseUserProfile(fbUser);
        setAuthUserId(profile.uid);
        setRole(profile.role);
        setIsFirebaseAdmin(profile.role === 'security');
        setUserName(profile.displayName || 'Campus Member');
        setUserEmail(profile.email);
        setUserDept(profile.departmentOrYear);
        setAuthReady(true);
        if (isNew) {
          setScreen('setup');
        } else if (screen === 'login' || screen === 'splash') {
          setScreen('feed');
        }
      } catch (err) {
        setAuthReady(true);
        notify(err instanceof Error ? err.message : 'Unable to load Firebase profile');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !authUserId) return;
    const unsubItems = subscribeToFirebaseItems((fbItems) => {
      setItems(
        fbItems.map((row) => ({
          id: row.id,
          type: row.type,
          status: row.status,
          title: row.title,
          category: row.category,
          building: row.building,
          spot: row.spot,
          timeAgo: formatTimestampRelative(row.createdAt),
          description: row.description,
          photo: row.photo,
          posterId: row.posterId,
          posterName: row.posterName,
          posterRole: row.posterRole,
          verificationQuestion: row.verificationQuestion,
          heldBySecurity: row.heldBySecurity,
          securityRef: row.securityRef,
        }))
      );
    });

    const unsubConvs = subscribeToFirebaseConversations(authUserId, (convs) => {
      const convMap: Record<string, FbConversation> = {};
      for (const c of convs) convMap[c.id] = c;
      setFbConversations(convMap);
      setChats((prev) =>
        convs.map((c) => {
          const isPoster = c.posterId === authUserId;
          const existingThread = prev.find((p) => p.id === c.id);
          return {
            id: c.id,
            itemId: c.itemId,
            peerName: isPoster ? c.claimantName : c.posterName,
            peerRole: isPoster ? c.claimantRole : c.posterRole,
            verificationQuestion: c.verificationQuestion,
            verificationAnswer: c.verificationAnswer,
            unread: 0,
            messages:
              existingThread?.messages && existingThread.messages.length > 0
                ? existingThread.messages
                : c.lastMessageText
                  ? [
                      {
                        id: `${c.id}_preview`,
                        from: isPoster ? 'them' : 'me',
                        text: c.lastMessageText,
                        time: formatTimestampRelative(c.lastMessageAt),
                      },
                    ]
                  : [],
          };
        })
      );
    });

    const unsubReports = subscribeToFirebaseReports(
      authUserId,
      userEmail,
      (fbReports) => {
        setReports(
          fbReports.map((r) => ({
            id: r.id,
            itemId: r.itemId,
            reason: r.reason,
            reporterName: r.reporterName,
            timeAgo: formatTimestampRelative(r.createdAt),
            status: r.status,
          }))
        );
      }
    );

    return () => {
      unsubItems();
      unsubConvs();
      unsubReports();
    };
  }, [authReady, authUserId, userEmail]);

  useEffect(() => {
    if (!authReady || !authUserId || screen !== 'chat') return;
    const conv = fbConversations[selectedChatId];
    if (!conv) return;
    const unsubMsgs = subscribeToFirebaseMessages(conv, authUserId, (msgs) => {
      setChats((prev) =>
        prev.map((c) =>
          c.id === conv.id
            ? {
                ...c,
                messages: msgs.map((m) => ({
                  id: m.id,
                  from: m.senderId === authUserId ? 'me' : 'them',
                  text: m.text,
                  time: formatTimestampRelative(m.createdAt),
                })),
              }
            : c
        )
      );
    });
    return () => unsubMsgs();
  }, [authReady, authUserId, screen, selectedChatId, fbConversations]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 2600);
  }

  function navigate(next: ScreenId) {
    if (screen !== 'detail' && screen !== 'chat') setLastScreen(screen);
    setScreen(next);
  }

  function switchPersona(nextRole: UserRole) {
    setRole(nextRole);
    if (nextRole === 'student') {
      setUserName('Maya Chen');
      setUserEmail('maya.chen@university.edu');
      setUserDept('Computer Science · 2027');
    } else if (nextRole === 'faculty') {
      setUserName('Dr. Priya Patel');
      setUserEmail('prof.patel@university.edu');
      setUserDept('Chemistry Department');
    } else {
      setUserName('Officer Ramirez');
      setUserEmail('security@university.edu');
      setUserDept('Campus Safety & Lost Desk');
    }
    notify(`Switched persona to ${roleLabel(nextRole)}`);
  }

  const unreadCount = useMemo(
    () => chats.reduce((sum, c) => sum + c.unread, 0),
    [chats]
  );

  const feedItems = useMemo(
    () =>
      items.filter((i) => {
        if (i.status !== 'active') return false;
        if (feedType !== 'all' && i.type !== feedType) return false;
        if (feedBuilding !== 'All' && i.building !== feedBuilding) return false;
        if (feedSecurityOnly && !i.heldBySecurity) return false;
        return true;
      }),
    [items, feedType, feedBuilding, feedSecurityOnly]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((i) => {
      if (i.status === 'archived') return false;
      if (!filterReturned && i.status === 'returned') return false;
      if (filterType !== 'all' && i.type !== filterType) return false;
      if (filterCat !== 'All' && i.category !== filterCat) return false;
      if (filterBldg !== 'All' && i.building !== filterBldg) return false;
      if (filterSecOnly && !i.heldBySecurity) return false;
      if (q) {
        const hay =
          `${i.title} ${i.description} ${i.building} ${i.spot} ${i.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    items,
    searchQuery,
    filterReturned,
    filterType,
    filterCat,
    filterBldg,
    filterSecOnly,
  ]);

  const activeFilterCount =
    (filterType !== 'all' ? 1 : 0) +
    (filterCat !== 'All' ? 1 : 0) +
    (filterBldg !== 'All' ? 1 : 0) +
    (filterSecOnly ? 1 : 0) +
    (filterReturned ? 1 : 0);

  const selectedItem = items.find((i) => i.id === selectedItemId) ?? items[0];
  const selectedChat = chats.find((c) => c.id === selectedChatId) ?? chats[0];
  const selectedChatItem = items.find((i) => i.id === selectedChat?.itemId);

  function openItem(id: string) {
    setSelectedItemId(id);
    navigate('detail');
  }

  function openChat(chatId: string) {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c))
    );
    setSelectedChatId(chatId);
    navigate('chat');
  }

  async function handlePublishPost() {
    if (!postTitle.trim() || postTitle.trim().length < 2) {
      notify('Please enter an item title (at least 2 characters)');
      return;
    }
    const isSecHold = role === 'security' && postSecHeld;
    const secRef = isSecHold
      ? `SEC-${Math.floor(1050 + Math.random() * 900)}`
      : '';

    if (authUserId) {
      try {
        const newId = await createFirebaseItem({
          posterId: authUserId,
          posterName: userName,
          posterRole: toRoleLabel(role),
          type: postType,
          title: postTitle.trim(),
          category: postCat,
          building: postBldg,
          spot: postSpot.trim() || 'General area',
          description: postDesc.trim() || 'Posted via CampusFind mobile app.',
          photo: isSafeImageUrl(postPhoto) ? postPhoto : '',
          verificationQuestion: postType === 'found' ? postVerifyQ.trim() : '',
          heldBySecurity: isSecHold,
          securityRef: secRef,
        });
        setPostTitle('');
        setPostSpot('');
        setPostDesc('');
        setPostVerifyQ('');
        setPostPhoto('');
        notify('Item published to Firestore');
        openItem(newId);
        return;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to publish item');
        return;
      }
    }

    const created: CampusItem = {
      id: `item_${Date.now()}`,
      type: postType,
      status: 'active',
      title: postTitle.trim(),
      category: postCat,
      building: postBldg,
      spot: postSpot.trim() || 'General area',
      timeAgo: 'Just now',
      description: postDesc.trim() || 'Posted via CampusFind mobile app.',
      photo: postPhoto,
      posterId: userId,
      posterName: userName,
      posterRole: roleLabel(role),
      verificationQuestion: postType === 'found' ? postVerifyQ.trim() : '',
      heldBySecurity: isSecHold,
      securityRef: secRef,
    };
    setItems((prev) => [created, ...prev]);
    setPostTitle('');
    setPostSpot('');
    setPostDesc('');
    setPostVerifyQ('');
    setPostPhoto('');
    notify('Item published to Campus Feed');
    openItem(created.id);
  }

  function handleStartClaim(item: CampusItem) {
    const existing = chats.find((c) => c.itemId === item.id);
    if (existing) {
      openChat(existing.id);
      return;
    }
    setVerifyAnswer('');
    setVerifyOpen(true);
  }

  async function handleSubmitVerification() {
    if (!verifyAnswer.trim()) {
      notify('Please enter a verification answer');
      return;
    }
    if (authUserId) {
      try {
        const posterRoleLabel =
          selectedItem.posterRole === 'Campus Security' ||
          selectedItem.posterRole === 'Faculty'
            ? selectedItem.posterRole
            : 'Student';
        const convId = await createFirebaseConversation({
          itemId: selectedItem.id,
          itemTitle: selectedItem.title,
          posterId: selectedItem.posterId,
          posterName: selectedItem.posterName,
          posterRole: posterRoleLabel,
          claimantId: authUserId,
          claimantName: userName,
          claimantRole: toRoleLabel(role),
          verificationQuestion:
            selectedItem.verificationQuestion || 'Ownership / Discovery Note',
          verificationAnswer: verifyAnswer.trim(),
        });
        setVerifyOpen(false);
        openChat(convId);
        notify(`Private chat opened with ${selectedItem.posterName}`);
        return;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to start chat');
        return;
      }
    }

    const newChat: ChatThread = {
      id: `chat_${Date.now()}`,
      itemId: selectedItem.id,
      peerName: selectedItem.posterName,
      peerRole: selectedItem.posterRole,
      verificationQuestion:
        selectedItem.verificationQuestion || 'Ownership / Discovery Note',
      verificationAnswer: verifyAnswer.trim(),
      unread: 0,
      messages: [
        {
          id: `m_${Date.now()}`,
          from: 'me',
          text: `Verification note: "${verifyAnswer.trim()}". Could we arrange a return?`,
          time: 'Now',
        },
      ],
    };
    setChats((prev) => [newChat, ...prev]);
    setVerifyOpen(false);
    openChat(newChat.id);
    notify(`Private chat opened with ${selectedItem.posterName}`);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (authUserId && fbConversations[selectedChat.id]) {
      try {
        await sendFirebaseMessage({
          conversation: fbConversations[selectedChat.id],
          senderId: authUserId,
          text: trimmed,
        });
        setChatInput('');
        return;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Message failed');
        return;
      }
    }

    setChats((prev) =>
      prev.map((c) =>
        c.id === selectedChat.id
          ? {
              ...c,
              messages: [
                ...c.messages,
                { id: `m_${Date.now()}`, from: 'me', text: trimmed, time: 'Now' },
              ],
            }
          : c
      )
    );
    setChatInput('');
  }

  const screenNavItems: { id: ScreenId; label: string }[] = [
    { id: 'splash', label: '1. Splash Screen' },
    { id: 'login', label: '2. Google Sign-In' },
    { id: 'setup', label: '3. Profile Setup' },
    { id: 'feed', label: '4. Home Feed' },
    { id: 'search', label: '5. Search & Filter' },
    { id: 'post', label: '6. Create Post Flow' },
    { id: 'detail', label: '7. Item Detail' },
    { id: 'inbox', label: '8. Messages Inbox' },
    { id: 'chat', label: '9. Private Chat Thread' },
    { id: 'profile', label: '10. Profile & My Posts' },
    { id: 'security', label: '11. Security Dashboard' },
  ];

  const showBottomTabs = ['feed', 'search', 'inbox', 'profile'].includes(screen);

  return (
    <div className="min-h-screen flex items-stretch justify-center gap-7 md:p-5">
      {/* Desktop Interactive Screen Flow Sidebar */}
      <aside className="hidden lg:flex w-[320px] bg-white border border-[#E5E7EB] rounded-[20px] p-5 flex-col gap-4 max-h-[calc(100vh-40px)] overflow-y-auto shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1B2A4A] text-[#F59E0B] grid place-items-center font-bold text-base">
            CF
          </div>
          <div>
            <div className="text-base font-bold text-[#1B2A4A]">CampusFind</div>
            <div className="text-xs text-[#4B5563]">
              Flutter &amp; HTML Clickable Prototype
            </div>
          </div>
        </div>

        <p className="text-xs text-[#4B5563] leading-relaxed">
          Click through every screen on the mobile device preview, switch campus
          roles, or jump directly to any screen below.
        </p>

        <div>
          <div className="text-xs font-semibold text-[#4B5563] mb-1.5">
            Active Persona / Role
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['student', 'faculty', 'security'] as UserRole[]).map((r) => (
              <button
                key={r}
                onClick={() => switchPersona(r)}
                className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                  role === r
                    ? 'bg-[#1B2A4A] text-white border-[#1B2A4A] font-semibold'
                    : 'bg-[#F8F9FA] text-[#4B5563] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                {r === 'security' ? 'Security' : roleLabel(r)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#4B5563] mb-1.5">
            Full Screen Flow
          </div>
          <div className="flex flex-col gap-1">
            {screenNavItems.map((nav) => (
              <button
                key={nav.id}
                onClick={() => {
                  if (nav.id === 'security' && role !== 'security') {
                    switchPersona('security');
                  }
                  navigate(nav.id);
                }}
                className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-[13px] text-left flex items-center justify-between transition-colors ${
                  screen === nav.id
                    ? 'bg-[#E8EDF5] text-[#1B2A4A] font-semibold border border-[#CBD5E1]'
                    : 'text-[#4B5563] hover:bg-[#F8F9FA] hover:text-[#111827] border border-transparent font-medium'
                }`}
              >
                <span>{nav.label}</span>
                <span>→</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-2 border-t border-[#E5E7EB]">
          <div className="text-xs font-semibold text-[#4B5563] mb-2">
            Brand Tokens · Poppins
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
            <div className="rounded-xl p-2 bg-[#1B2A4A] text-white">
              Navy
              <br />
              #1B2A4A
            </div>
            <div className="rounded-xl p-2 bg-[#F59E0B] text-[#111C33]">
              Amber
              <br />
              #F59E0B
            </div>
            <div className="rounded-xl p-2 bg-[#F8F9FA] text-[#111827] border border-[#E5E7EB]">
              Off-White
              <br />
              #F8F9FA
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Preview Frame */}
      <main className="flex items-center justify-center w-full md:w-auto">
        <div className="w-full md:w-[393px] h-screen md:h-[820px] md:max-h-[calc(100vh-40px)] bg-[#F8F9FA] md:rounded-[38px] md:border-[10px] md:border-[#182032] md:shadow-2xl overflow-hidden relative flex flex-col">
          {/* 1. SPLASH */}
          {screen === 'splash' && (
            <div className="h-full bg-gradient-to-b from-[#111C33] to-[#1B2A4A] text-white p-6 flex flex-col justify-between items-center text-center">
              <div className="mt-14">
                <div className="w-20 h-20 rounded-[22px] bg-[#F59E0B]/15 border border-[#F59E0B]/45 grid place-items-center mx-auto mb-5">
                  <Shield className="w-9 h-9 text-[#F59E0B]" />
                </div>
                <h1 className="text-[30px] font-bold tracking-tight mb-2">
                  CampusFind
                </h1>
                <p className="text-sm text-[#CBD5E1] max-w-[260px] mx-auto leading-relaxed">
                  Campus lost-and-found for students, faculty, and campus
                  security.
                </p>
              </div>
              <div className="w-full flex flex-col gap-2.5 mb-3">
                <button
                  onClick={() => navigate('login')}
                  className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111C33] font-semibold text-[15px] transition-colors"
                >
                  Get Started with Campus Email
                </button>
                <button
                  onClick={() => navigate('feed')}
                  className="w-full min-h-[46px] rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-sm"
                >
                  Enter Demo as {roleLabel(role)}
                </button>
              </div>
            </div>
          )}

          {/* 2. GOOGLE SIGN-IN */}
          {(screen === 'login' || screen === 'otp') && (
            <>
              <header className="bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between">
                <button
                  onClick={() => navigate('splash')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <span className="font-semibold text-[17px]">Campus Sign In</span>
                <div className="w-[44px]" />
              </header>
              <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-[#1B2A4A] mt-2 mb-2">
                    Find what matters on campus
                  </h2>
                  <p className="text-sm text-[#4B5563] mb-6 leading-relaxed">
                    Sign in with Google via Firebase Authentication to post lost
                    or found items and message posters privately in real time.
                  </p>
                  <div className="bg-[#E8EDF5] border border-[#CBD5E1] rounded-xl p-3.5 text-xs text-[#1B2A4A] leading-relaxed">
                    Signed-in users sync directly with Cloud Firestore. Your
                    email address stays private and is never shown on public
                    listings or chat cards.
                  </div>
                </div>
                <div className="space-y-2.5">
                  <button
                    onClick={async () => {
                      try {
                        await signInWithGoogleFirebase();
                        notify('Signed in with Google');
                      } catch (err) {
                        notify(
                          err instanceof Error
                            ? err.message
                            : 'Google sign-in failed'
                        );
                      }
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111C33] font-semibold text-[15px]"
                  >
                    Continue with Google
                  </button>
                  <button
                    onClick={() => navigate('feed')}
                    className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] bg-white text-[#1B2A4A] font-semibold text-sm"
                  >
                    Browse Offline Preview
                  </button>
                  <p className="text-xs text-[#4B5563] text-center mt-2">
                    Protected by Firebase Auth &amp; Firestore Security Rules.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* 3. PROFILE SETUP */}
          {screen === 'setup' && (
            <>
              <header className="bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between">
                <button
                  onClick={() => navigate(authUserId ? 'feed' : 'login')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <span className="font-semibold text-[17px]">Complete Profile</span>
                <div className="w-[44px]" />
              </header>
              <div className="flex-1 p-5 flex flex-col justify-between overflow-y-auto">
                <div>
                  <h2 className="text-[22px] font-bold text-[#1B2A4A] mt-1 mb-1.5">
                    Set up your campus profile
                  </h2>
                  <p className="text-[13.5px] text-[#4B5563] mb-5">
                    Only your display name and campus role appear alongside your
                    listings.
                  </p>
                  <label className="block text-[13px] font-semibold mb-1.5">
                    Display Name
                  </label>
                  <input
                    value={userName}
                    maxLength={80}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm mb-3.5"
                  />
                  <label className="block text-[13px] font-semibold mb-1.5">
                    Campus Affiliation
                  </label>
                  <select
                    value={role === 'security' ? 'student' : role}
                    disabled={role === 'security'}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm mb-3.5"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty / Staff</option>
                  </select>
                  <label className="block text-[13px] font-semibold mb-1.5">
                    Department or Class Year
                  </label>
                  <input
                    value={userDept}
                    maxLength={100}
                    onChange={(e) => setUserDept(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  />
                </div>
                <button
                  onClick={async () => {
                    if (authUserId) {
                      try {
                        await updateFirebaseUserProfile({
                          uid: authUserId,
                          displayName: userName,
                          role,
                          departmentOrYear: userDept,
                          isAdmin: isFirebaseAdmin,
                        });
                        notify('Profile saved to Firestore');
                      } catch (err) {
                        notify(
                          err instanceof Error
                            ? err.message
                            : 'Profile update failed'
                        );
                        return;
                      }
                    }
                    navigate('feed');
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111C33] font-semibold text-[15px] mt-4"
                >
                  Finish Setup
                </button>
              </div>
            </>
          )}

          {/* 5. HOME FEED */}
          {screen === 'feed' && (
            <>
              <header className="bg-[#1B2A4A] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
                <span className="text-[19px] font-bold tracking-tight whitespace-nowrap">
                  CampusFind
                </span>
                <button
                  onClick={() => setFeedSecurityOnly((v) => !v)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    feedSecurityOnly
                      ? 'bg-[#F59E0B] text-[#111C33]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {feedSecurityOnly ? 'Showing Security ✓' : 'Security Desk'}
                </button>
              </header>
              <div className="bg-white border-b border-[#E5E7EB] px-4 py-3 flex flex-col gap-2.5 shrink-0">
                <div className="grid grid-cols-3 gap-1 bg-[#E8EDF5] p-1 rounded-xl">
                  {(['all', 'lost', 'found'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setFeedType(t)}
                      className={`min-h-[36px] rounded-lg text-[13px] capitalize transition-colors ${
                        feedType === t
                          ? 'bg-white text-[#1B2A4A] font-semibold shadow-sm'
                          : 'text-[#1B2A4A] font-medium'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {['All', ...BUILDINGS].map((b) => (
                    <button
                      key={b}
                      onClick={() => setFeedBuilding(b)}
                      className={`min-h-[34px] px-3.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 ${
                        feedBuilding === b
                          ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                          : 'bg-white text-[#4B5563] border-[#E5E7EB]'
                      }`}
                    >
                      {b === 'All' ? 'All Buildings' : b}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {feedItems.length === 0 ? (
                  <div className="text-center py-12 text-sm text-[#4B5563]">
                    No active items match this filter.
                    <div className="mt-3">
                      <button
                        onClick={() => {
                          setFeedType('all');
                          setFeedBuilding('All');
                          setFeedSecurityOnly(false);
                        }}
                        className="px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white font-semibold text-[#1B2A4A]"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </div>
                ) : (
                  feedItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => openItem(item.id)}
                      className="w-full bg-white border border-[#E5E7EB] hover:border-[#CBD5E1] rounded-2xl p-3 flex gap-3 text-left transition-colors"
                    >
                      <ItemThumb src={item.photo} alt={item.title} />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              item.type === 'lost'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#D1FAE5] text-[#047857]'
                            }`}
                          >
                            {item.type.toUpperCase()}
                          </span>
                          {item.heldBySecurity && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1B2A4A]">
                              Security Desk
                            </span>
                          )}
                        </div>
                        <div className="text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2">
                          {item.title}
                        </div>
                        <div className="text-xs font-medium text-[#4B5563] truncate">
                          {item.building} · {item.timeAgo} · {item.posterRole}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {/* 6. SEARCH & FILTER */}
          {screen === 'search' && (
            <>
              <header className="bg-[#1B2A4A] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
                <span className="text-[17px] font-semibold">
                  Search &amp; Filter
                </span>
                <button
                  onClick={() => setFilterOpen(true)}
                  className="min-h-[36px] px-3 rounded-xl bg-[#F59E0B] text-[#111C33] text-xs font-semibold flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </button>
              </header>
              <div className="bg-white border-b border-[#E5E7EB] p-3.5 shrink-0">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search headphones, keys, CSIT Department..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] text-sm focus:outline-none focus:border-[#1B2A4A]"
                />
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                <div className="text-xs font-medium text-[#4B5563]">
                  {searchResults.length} matching item
                  {searchResults.length === 1 ? '' : 's'}
                </div>
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => openItem(item.id)}
                    className="w-full bg-white border border-[#E5E7EB] rounded-2xl p-3 flex gap-3 text-left"
                  >
                    <ItemThumb src={item.photo} alt={item.title} />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            item.status === 'returned'
                              ? 'bg-[#F3F4F6] text-[#374151]'
                              : item.type === 'lost'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#D1FAE5] text-[#047857]'
                          }`}
                        >
                          {item.status === 'returned'
                            ? 'RETURNED'
                            : item.type.toUpperCase()}
                        </span>
                        {item.heldBySecurity && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1B2A4A]">
                            Security Desk
                          </span>
                        )}
                      </div>
                      <div className="text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2">
                        {item.title}
                      </div>
                      <div className="text-xs font-medium text-[#4B5563] truncate">
                        {item.building} · {item.timeAgo} · {item.posterRole}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              {filterOpen && (
                <div className="absolute inset-0 bg-[#111C33]/50 flex items-end z-40">
                  <div className="w-full bg-white rounded-t-3xl p-5 max-h-[85%] overflow-y-auto">
                    <div className="w-10 h-1 bg-[#D1D5DB] rounded-full mx-auto mb-3.5" />
                    <div className="flex items-center justify-between mb-3.5">
                      <h3 className="text-[17px] font-bold text-[#1B2A4A]">
                        Filter Items
                      </h3>
                      <button
                        onClick={() => {
                          setFilterType('all');
                          setFilterCat('All');
                          setFilterBldg('All');
                          setFilterSecOnly(false);
                          setFilterReturned(false);
                        }}
                        className="text-xs font-semibold text-[#1B2A4A]"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Post Status
                        </label>
                        <select
                          value={filterType}
                          onChange={(e) =>
                            setFilterType(e.target.value as 'all' | 'lost' | 'found')
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] text-sm"
                        >
                          <option value="all">All (Lost &amp; Found)</option>
                          <option value="lost">Lost Only</option>
                          <option value="found">Found Only</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Category
                        </label>
                        <select
                          value={filterCat}
                          onChange={(e) => setFilterCat(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] text-sm"
                        >
                          <option value="All">All Categories</option>
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Campus Building
                        </label>
                        <select
                          value={filterBldg}
                          onChange={(e) => setFilterBldg(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] text-sm"
                        >
                          <option value="All">All Buildings</option>
                          {BUILDINGS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="flex items-center gap-2.5 min-h-[44px] text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filterSecOnly}
                          onChange={(e) => setFilterSecOnly(e.target.checked)}
                          className="w-4 h-4"
                        />
                        Held at Campus Security Desk only
                      </label>
                      <label className="flex items-center gap-2.5 min-h-[44px] text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filterReturned}
                          onChange={(e) => setFilterReturned(e.target.checked)}
                          className="w-4 h-4"
                        />
                        Include already Returned items
                      </label>
                      <button
                        onClick={() => setFilterOpen(false)}
                        className="w-full min-h-[46px] rounded-xl bg-[#F59E0B] text-[#111C33] font-semibold text-sm"
                      >
                        Apply Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 7. CREATE POST */}
          {screen === 'post' && (
            <>
              <header className="bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between shrink-0">
                <button
                  onClick={() => navigate('feed')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
                <span className="font-semibold text-[17px]">
                  Post Lost or Found Item
                </span>
                <div className="w-[44px]" />
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-1 bg-[#E8EDF5] p-1 rounded-xl">
                  <button
                    onClick={() => setPostType('found')}
                    className={`min-h-[38px] rounded-lg text-[13px] ${
                      postType === 'found'
                        ? 'bg-white text-[#1B2A4A] font-semibold shadow-sm'
                        : 'text-[#1B2A4A] font-medium'
                    }`}
                  >
                    I Found Something
                  </button>
                  <button
                    onClick={() => setPostType('lost')}
                    className={`min-h-[38px] rounded-lg text-[13px] ${
                      postType === 'lost'
                        ? 'bg-white text-[#1B2A4A] font-semibold shadow-sm'
                        : 'text-[#1B2A4A] font-medium'
                    }`}
                  >
                    I Lost Something
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Item Photo
                  </label>
                  <div className="flex gap-2">
                    <label className="flex-1 min-h-[44px] rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1B2A4A] grid place-items-center cursor-pointer">
                      Upload / Camera
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const compressed = await compressImageFileToDataUrl(f);
                            setPostPhoto(compressed);
                          } catch (err) {
                            notify(
                              err instanceof Error
                                ? err.message
                                : 'Unable to process photo'
                            );
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setPostPhoto(
                          SAMPLE_IMAGES[postSampleIdx % SAMPLE_IMAGES.length]
                        );
                        setPostSampleIdx((n) => n + 1);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1B2A4A]"
                    >
                      Use Sample Photo
                    </button>
                  </div>
                  {postPhoto && (
                    <img
                      src={postPhoto}
                      alt="Upload preview"
                      className="mt-2 w-full h-36 object-cover rounded-xl border border-[#E5E7EB]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Item Title
                  </label>
                  <input
                    value={postTitle}
                    maxLength={120}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="e.g., Black Sony Wireless Headphones"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category
                  </label>
                  <select
                    value={postCat}
                    onChange={(e) => setPostCat(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {postCat === 'Keys & IDs' && (
                  <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl p-3 text-xs text-[#111C33]">
                    Privacy reminder: Cover student ID numbers, driver&apos;s
                    license digits, or credit card numbers before posting photos.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Campus Building / Zone
                  </label>
                  <select
                    value={postBldg}
                    onChange={(e) => setPostBldg(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  >
                    {BUILDINGS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Specific Spot (Optional)
                  </label>
                  <input
                    value={postSpot}
                    maxLength={160}
                    onChange={(e) => setPostSpot(e.target.value)}
                    placeholder="e.g., 2nd floor quiet study table"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Description
                  </label>
                  <textarea
                    value={postDesc}
                    maxLength={1000}
                    onChange={(e) => setPostDesc(e.target.value)}
                    placeholder="Color, brand, or helpful context..."
                    className="w-full min-h-[80px] p-3 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                  />
                </div>

                {postType === 'found' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Ownership Verification Question
                    </label>
                    <input
                      value={postVerifyQ}
                      maxLength={240}
                      onChange={(e) => setPostVerifyQ(e.target.value)}
                      placeholder="e.g., What sticker or mark is on it?"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm mb-2"
                    />
                    <div className="flex gap-1.5 overflow-x-auto">
                      {[
                        'What sticker or case design is on it?',
                        'What item is inside the front pocket?',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPostVerifyQ(preset)}
                          className="px-3 py-1.5 rounded-full border border-[#E5E7EB] bg-white text-xs text-[#4B5563] whitespace-nowrap"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {role === 'security' && (
                  <label className="flex items-center gap-2.5 min-h-[44px] text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={postSecHeld}
                      onChange={(e) => setPostSecHeld(e.target.checked)}
                      className="w-4 h-4"
                    />
                    Log as Held at Campus Security Desk
                  </label>
                )}

                <button
                  onClick={handlePublishPost}
                  className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111C33] font-semibold text-[15px]"
                >
                  Publish Post
                </button>
              </div>
            </>
          )}

          {/* 8. ITEM DETAIL */}
          {screen === 'detail' && selectedItem && (
            <>
              <header className="bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between shrink-0">
                <button
                  onClick={() => navigate(lastScreen || 'feed')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <span className="font-semibold text-[17px]">Item Details</span>
                <button
                  onClick={() => setReportOpen(true)}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Report post"
                >
                  <Flag className="w-4 h-4 text-[#4B5563]" />
                </button>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                <div className="h-[200px] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#E8EDF5] grid place-items-center">
                  {selectedItem.photo ? (
                    <img
                      src={selectedItem.photo}
                      alt={selectedItem.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-medium text-[#1B2A4A]">
                      No photo attached
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        selectedItem.status === 'returned'
                          ? 'bg-[#F3F4F6] text-[#374151]'
                          : selectedItem.type === 'lost'
                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                            : 'bg-[#D1FAE5] text-[#047857]'
                      }`}
                    >
                      {selectedItem.status === 'returned'
                        ? 'RETURNED'
                        : selectedItem.type.toUpperCase()}
                    </span>
                    {selectedItem.heldBySecurity && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1B2A4A]">
                        Held at Security Desk{' '}
                        {selectedItem.securityRef
                          ? `· ${selectedItem.securityRef}`
                          : ''}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-[#111827] leading-snug">
                    {selectedItem.title}
                  </h2>
                  <p className="text-xs font-medium text-[#4B5563] mt-1">
                    {selectedItem.category} · Posted {selectedItem.timeAgo}
                  </p>
                </div>

                {selectedItem.heldBySecurity && (
                  <div className="bg-[#E8EDF5] border border-[#CBD5E1] rounded-xl p-3 text-xs text-[#1B2A4A] leading-relaxed">
                    <strong>Campus Security Custody:</strong> Bring student/faculty
                    ID to Campus Security Office (7am–10pm). Ref:{' '}
                    <strong>{selectedItem.securityRef || 'SEC-DESK'}</strong>.
                  </div>
                )}

                <div className="bg-white border border-[#E5E7EB] rounded-xl p-3.5">
                  <div className="text-xs font-semibold text-[#4B5563] mb-0.5">
                    Campus Location
                  </div>
                  <div className="text-[14.5px] font-semibold text-[#1B2A4A]">
                    {selectedItem.building}
                  </div>
                  <div className="text-[13px] text-[#4B5563]">
                    {selectedItem.spot}
                  </div>
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-xl p-3.5">
                  <div className="text-xs font-semibold text-[#4B5563] mb-1">
                    Description
                  </div>
                  <div className="text-sm text-[#111827] leading-relaxed">
                    {selectedItem.description}
                  </div>
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#4B5563]">Posted by</div>
                    <div className="text-sm font-semibold text-[#111827]">
                      {selectedItem.posterName} · {selectedItem.posterRole}
                    </div>
                  </div>
                  {role === 'security' &&
                    !selectedItem.heldBySecurity &&
                    selectedItem.status === 'active' && (
                      <button
                        onClick={async () => {
                          const ref = `SEC-${Math.floor(1050 + Math.random() * 900)}`;
                          if (authUserId) {
                            try {
                              await markFirebaseItemHeldBySecurity(selectedItem.id, ref);
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Update failed');
                              return;
                            }
                          } else {
                            setItems((prev) =>
                              prev.map((i) =>
                                i.id === selectedItem.id
                                  ? {
                                      ...i,
                                      heldBySecurity: true,
                                      securityRef: ref,
                                    }
                                  : i
                              )
                            );
                          }
                          notify('Marked as Held at Security Desk');
                        }}
                        className="px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#1B2A4A]"
                      >
                        Mark Held
                      </button>
                    )}
                </div>
              </div>

              <div className="bg-white border-t border-[#E5E7EB] px-4 py-3 shrink-0">
                {selectedItem.status === 'returned' ? (
                  <button
                    disabled
                    className="w-full min-h-[46px] rounded-xl border border-[#E5E7EB] text-[#9CA3AF] font-semibold text-sm"
                  >
                    This item has been returned
                  </button>
                ) : selectedItem.posterId === userId ||
                  (role === 'security' && selectedItem.heldBySecurity) ? (
                  <button
                    onClick={async () => {
                      if (authUserId) {
                        try {
                          await markFirebaseItemReturned(selectedItem.id);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Update failed');
                          return;
                        }
                      } else {
                        setItems((prev) =>
                          prev.map((i) =>
                            i.id === selectedItem.id
                              ? { ...i, status: 'returned' }
                              : i
                          )
                        );
                      }
                      notify('Marked as Returned!');
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] text-[#111C33] font-semibold text-[15px]"
                  >
                    Mark as Returned
                  </button>
                ) : (
                  <button
                    onClick={() => handleStartClaim(selectedItem)}
                    className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111C33] font-semibold text-[15px]"
                  >
                    {selectedItem.type === 'found'
                      ? 'Claim & Verify Ownership'
                      : 'I Found This — Message Poster'}
                  </button>
                )}
              </div>

              {verifyOpen && (
                <div className="absolute inset-0 bg-[#111C33]/50 flex items-end z-40">
                  <div className="w-full bg-white rounded-t-3xl p-5">
                    <div className="w-10 h-1 bg-[#D1D5DB] rounded-full mx-auto mb-3.5" />
                    <h3 className="text-[17px] font-bold text-[#1B2A4A] mb-1">
                      Verify Ownership
                    </h3>
                    <p className="text-xs text-[#4B5563] mb-3">
                      Your answer is shared privately with the poster in your
                      1-on-1 chat thread.
                    </p>
                    <div className="bg-[#E8EDF5] rounded-xl p-3 text-xs font-semibold text-[#1B2A4A] mb-3">
                      {selectedItem.verificationQuestion ||
                        'Briefly describe where you lost or found this item.'}
                    </div>
                    <textarea
                      value={verifyAnswer}
                      maxLength={500}
                      onChange={(e) => setVerifyAnswer(e.target.value)}
                      placeholder="Describe the detail clearly..."
                      className="w-full min-h-[84px] p-3 rounded-xl border border-[#E5E7EB] text-sm mb-3"
                    />
                    <div className="flex gap-2.5">
                      <button
                        onClick={() => setVerifyOpen(false)}
                        className="flex-1 min-h-[46px] rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#1B2A4A]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSubmitVerification}
                        className="flex-[2] min-h-[46px] rounded-xl bg-[#F59E0B] text-[#111C33] text-sm font-semibold"
                      >
                        Send &amp; Open Chat
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {reportOpen && (
                <div className="absolute inset-0 bg-[#111C33]/50 flex items-end z-40">
                  <div className="w-full bg-white rounded-t-3xl p-5">
                    <div className="w-10 h-1 bg-[#D1D5DB] rounded-full mx-auto mb-3.5" />
                    <h3 className="text-[17px] font-bold text-[#1B2A4A] mb-1">
                      Report Post to Campus Security
                    </h3>
                    <p className="text-xs text-[#4B5563] mb-3">
                      Reports go straight to the Campus Security Moderation
                      Queue.
                    </p>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] text-sm mb-3.5"
                    >
                      <option value="Exposed ID / sensitive number">
                        Exposed ID / sensitive number
                      </option>
                      <option value="Spam or duplicate listing">
                        Spam or duplicate listing
                      </option>
                      <option value="Wrong campus location">
                        Wrong campus location
                      </option>
                      <option value="Inappropriate content">
                        Inappropriate content
                      </option>
                    </select>
                    <div className="flex gap-2.5">
                      <button
                        onClick={() => setReportOpen(false)}
                        className="flex-1 min-h-[46px] rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#1B2A4A]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={async () => {
                          if (authUserId) {
                            try {
                              await submitFirebaseReport({
                                itemId: selectedItem.id,
                                itemTitle: selectedItem.title,
                                reporterId: authUserId,
                                reporterName: userName,
                                reason: reportReason,
                              });
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Report failed');
                              return;
                            }
                          } else {
                            setReports((prev) => [
                              {
                                id: `rep_${Date.now()}`,
                                itemId: selectedItem.id,
                                reason: reportReason,
                                reporterName: userName,
                                timeAgo: 'Just now',
                                status: 'pending',
                              },
                              ...prev,
                            ]);
                          }
                          setReportOpen(false);
                          notify('Report sent to Campus Security queue');
                        }}
                        className="flex-[2] min-h-[46px] rounded-xl bg-[#1B2A4A] text-white text-sm font-semibold"
                      >
                        Submit Report
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 9. INBOX */}
          {screen === 'inbox' && (
            <>
              <header className="bg-[#1B2A4A] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
                <span className="text-[17px] font-semibold">
                  Private Messages
                </span>
                <span className="text-xs text-[#CBD5E1]">Encrypted Threads</span>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {chats.map((c) => {
                  const item = items.find((i) => i.id === c.itemId);
                  const last = c.messages[c.messages.length - 1];
                  return (
                    <button
                      key={c.id}
                      onClick={() => openChat(c.id)}
                      className="w-full bg-white border border-[#E5E7EB] rounded-2xl p-3 flex gap-3 text-left"
                    >
                      <ItemThumb
                        src={item?.photo || ''}
                        alt={item?.title || 'Item'}
                        size={60}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#111827] truncate">
                            {c.peerName} · {c.peerRole}
                          </span>
                          {c.unread > 0 && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#111C33]">
                              New
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#1B2A4A] truncate mt-0.5">
                          {item?.title || 'Campus Item'}
                        </div>
                        <div className="text-xs text-[#4B5563] truncate mt-0.5">
                          {last?.text}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* 10. CHAT THREAD */}
          {screen === 'chat' && selectedChat && (
            <>
              <header className="bg-white border-b border-[#E5E7EB] px-3 py-2.5 flex items-center gap-2 shrink-0">
                <button
                  onClick={() => navigate('inbox')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-[#F8F9FA]"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {selectedChat.peerName} ({selectedChat.peerRole})
                  </div>
                  <div className="text-[11.5px] text-[#4B5563] truncate">
                    {selectedChatItem
                      ? `${selectedChatItem.title} · ${selectedChatItem.building}`
                      : 'Campus Item'}
                  </div>
                </div>
                {selectedChatItem && (
                  <button
                    onClick={() => openItem(selectedChatItem.id)}
                    className="min-h-[36px] px-3 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#1B2A4A]"
                  >
                    Item
                  </button>
                )}
              </header>
              <div className="px-3.5 py-2.5 bg-[#E8EDF5] border-b border-[#CBD5E1] text-xs text-[#1B2A4A] shrink-0">
                <strong>Verification Answer:</strong>{' '}
                {selectedChat.verificationAnswer}
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
                {selectedChat.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-snug ${
                      m.from === 'me'
                        ? 'self-end bg-[#1B2A4A] text-white rounded-br-sm'
                        : 'self-start bg-white text-[#111827] border border-[#E5E7EB] rounded-bl-sm'
                    }`}
                  >
                    <div>{m.text}</div>
                    <div className="text-[10px] opacity-70 mt-1">{m.time}</div>
                  </div>
                ))}
              </div>
              {selectedChatItem?.status === 'returned' ? (
                <div className="p-3 bg-[#D1FAE5] text-[#047857] text-xs font-semibold text-center">
                  Item marked as Returned — conversation archived.
                </div>
              ) : (
                <div className="bg-white border-t border-[#E5E7EB] p-3 shrink-0">
                  <div className="flex gap-1.5 overflow-x-auto pb-2">
                    {[
                      'Let us meet at the Campus Security Desk.',
                      'Can we meet at the Cafeteria?',
                      'I can meet at the CSIT Department entrance.',
                    ].map((msg) => (
                      <button
                        key={msg}
                        onClick={() => sendMessage(msg)}
                        className="px-3 py-1.5 rounded-full border border-[#E5E7EB] bg-white text-xs text-[#4B5563] whitespace-nowrap shrink-0"
                      >
                        {msg.split('at the ')[1].replace('.', '')}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') sendMessage(chatInput);
                      }}
                      placeholder="Message privately..."
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] text-sm"
                    />
                    <button
                      onClick={() => sendMessage(chatInput)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#F59E0B] text-[#111C33] font-semibold text-sm"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 11. PROFILE */}
          {screen === 'profile' && (
            <>
              <header className="bg-[#1B2A4A] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
                <span className="text-[17px] font-semibold">
                  Profile &amp; My Posts
                </span>
                <button
                  onClick={async () => {
                    if (authUserId) {
                      await signOutFirebase();
                      setAuthUserId(null);
                    }
                    navigate('login');
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-white/15 text-xs font-semibold"
                >
                  {authUserId ? 'Sign Out' : 'Sign In'}
                </button>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="bg-[#1B2A4A] text-white rounded-2xl p-4">
                  <div className="text-lg font-bold">{userName}</div>
                  <div className="text-[13px] text-[#CBD5E1] mt-0.5">
                    {roleLabel(role)} · {userDept}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1.5">{userEmail}</div>
                </div>

                {role === 'security' ? (
                  <button
                    onClick={() => navigate('security')}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#F59E0B] text-[#111C33] font-semibold text-sm flex items-center justify-between"
                  >
                    <span>Open Security Staff Dashboard</span>
                    <span>
                      {reports.filter((r) => r.status === 'pending').length}{' '}
                      Pending →
                    </span>
                  </button>
                ) : (
                  <div className="bg-[#E8EDF5] border border-[#CBD5E1] rounded-xl p-3 text-xs text-[#1B2A4A]">
                    Campus Security Lost &amp; Found Desk is open daily 7am–10pm
                    in the Campus Safety Building.
                  </div>
                )}

                <div>
                  <div className="text-[15px] font-bold text-[#1B2A4A] mb-2.5">
                    My Posted Items (
                    {items.filter((i) => i.posterId === userId).length})
                  </div>
                  <div className="space-y-2.5">
                    {items
                      .filter((i) => i.posterId === userId)
                      .map((item) => (
                        <button
                          key={item.id}
                          onClick={() => openItem(item.id)}
                          className="w-full bg-white border border-[#E5E7EB] rounded-2xl p-3 flex gap-3 text-left"
                        >
                          <ItemThumb src={item.photo} alt={item.title} />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <span
                              className={`self-start text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                item.status === 'returned'
                                  ? 'bg-[#F3F4F6] text-[#374151]'
                                  : item.type === 'lost'
                                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                    : 'bg-[#D1FAE5] text-[#047857]'
                              }`}
                            >
                              {item.status === 'returned'
                                ? 'RETURNED'
                                : item.type.toUpperCase()}
                            </span>
                            <div className="text-[15px] font-semibold text-[#111827] truncate">
                              {item.title}
                            </div>
                            <div className="text-xs text-[#4B5563]">
                              {item.building} · {item.timeAgo}
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 12. SECURITY STAFF DASHBOARD */}
          {screen === 'security' && (
            <>
              <header className="bg-[#1B2A4A] text-white px-3 py-3 flex items-center justify-between shrink-0">
                <button
                  onClick={() => navigate('profile')}
                  className="min-w-[44px] min-h-[44px] grid place-items-center rounded-xl hover:bg-white/10"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <span className="font-semibold text-[17px]">
                  Security Staff Desk
                </span>
                <div className="w-[44px]" />
              </header>
              <div className="bg-white border-b border-[#E5E7EB] p-3 shrink-0">
                <div className="grid grid-cols-3 gap-1 bg-[#E8EDF5] p-1 rounded-xl">
                  {(
                    [
                      ['dropoff', 'Log Drop-Off'],
                      ['queue', 'Moderation'],
                      ['inventory', 'Desk Held'],
                    ] as const
                  ).map(([id, lbl]) => (
                    <button
                      key={id}
                      onClick={() => setSecTab(id)}
                      className={`min-h-[36px] rounded-lg text-xs ${
                        secTab === id
                          ? 'bg-white text-[#1B2A4A] font-semibold shadow-sm'
                          : 'text-[#1B2A4A] font-medium'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {secTab === 'dropoff' && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-[#1B2A4A]">
                      Log Walk-In Desk Drop-Off
                    </h3>
                    <p className="text-xs text-[#4B5563]">
                      Publishes a Found listing immediately marked as Held at
                      Campus Security Desk.
                    </p>
                    <input
                      value={secTitle}
                      onChange={(e) => setSecTitle(e.target.value)}
                      placeholder="Item Title (e.g., Silver MacBook Charger)"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                    />
                    <select
                      value={secCat}
                      onChange={(e) => setSecCat(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      value={secFrom}
                      onChange={(e) => setSecFrom(e.target.value)}
                      placeholder="Turned In From (e.g., Dining Commons)"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                    />
                    <input
                      value={secVq}
                      onChange={(e) => setSecVq(e.target.value)}
                      placeholder="Verification Question"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] bg-white text-sm"
                    />
                    <button
                      onClick={async () => {
                        if (!secTitle.trim() || secTitle.trim().length < 2) {
                          notify('Enter an item title (at least 2 characters)');
                          return;
                        }
                        const ref = `SEC-${Math.floor(1050 + Math.random() * 900)}`;
                        if (authUserId) {
                          try {
                            await createFirebaseItem({
                              posterId: authUserId,
                              posterName: userName,
                              posterRole: 'Campus Security',
                              type: 'found',
                              title: secTitle.trim(),
                              category: secCat,
                              building: 'CMS',
                              spot: secFrom.trim() || 'Front counter intake',
                              description:
                                'Logged directly at Campus Security Lost & Found desk.',
                              photo: '',
                              verificationQuestion: secVq.trim(),
                              heldBySecurity: true,
                              securityRef: ref,
                            });
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Unable to log drop-off');
                            return;
                          }
                        } else {
                          setItems((prev) => [
                            {
                              id: `item_${Date.now()}`,
                              type: 'found',
                              status: 'active',
                              title: secTitle.trim(),
                              category: secCat,
                              building: 'CMS',
                              spot: secFrom.trim() || 'Front counter intake',
                              timeAgo: 'Just now',
                              description:
                                'Logged directly at Campus Security Lost & Found desk.',
                              photo: '',
                              posterId: userId,
                              posterName: userName,
                              posterRole: 'Campus Security',
                              verificationQuestion: secVq.trim(),
                              heldBySecurity: true,
                              securityRef: ref,
                            },
                            ...prev,
                          ]);
                        }
                        setSecTitle('');
                        setSecFrom('');
                        setSecVq('');
                        setSecTab('inventory');
                        notify(`Logged desk drop-off ${ref}`);
                      }}
                      className="w-full min-h-[48px] rounded-xl bg-[#F59E0B] text-[#111C33] font-semibold text-sm"
                    >
                      Publish &amp; Assign SEC Ref
                    </button>
                  </div>
                )}

                {secTab === 'queue' && (
                  <div className="space-y-3">
                    {reports.filter((r) => r.status === 'pending').length ===
                    0 ? (
                      <div className="text-center py-10 text-sm text-[#4B5563]">
                        Moderation queue is clear.
                      </div>
                    ) : (
                      reports
                        .filter((r) => r.status === 'pending')
                        .map((r) => {
                          const item = items.find((i) => i.id === r.itemId);
                          return (
                            <div
                              key={r.id}
                              className="bg-white border border-[#E5E7EB] rounded-2xl p-3.5"
                            >
                              <div className="text-xs font-semibold text-[#B91C1C]">
                                Flagged: {r.reason}
                              </div>
                              <div className="text-[15px] font-semibold text-[#111827] mt-0.5">
                                {item?.title || 'Removed item'}
                              </div>
                              <div className="text-xs text-[#4B5563] mt-0.5 mb-3">
                                Reported by {r.reporterName} · {r.timeAgo}
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={async () => {
                                    if (authUserId) {
                                      try {
                                        await resolveFirebaseReport({
                                          reportId: r.id,
                                          itemId: r.itemId,
                                          archiveItem: false,
                                        });
                                      } catch (err) {
                                        notify(err instanceof Error ? err.message : 'Action failed');
                                        return;
                                      }
                                    } else {
                                      setReports((prev) =>
                                        prev.map((rep) =>
                                          rep.id === r.id
                                            ? { ...rep, status: 'dismissed' }
                                            : rep
                                        )
                                      );
                                    }
                                    notify('Report dismissed');
                                  }}
                                  className="flex-1 min-h-[38px] rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#1B2A4A]"
                                >
                                  Dismiss
                                </button>
                                <button
                                  onClick={async () => {
                                    if (authUserId) {
                                      try {
                                        await resolveFirebaseReport({
                                          reportId: r.id,
                                          itemId: r.itemId,
                                          archiveItem: true,
                                        });
                                      } catch (err) {
                                        notify(err instanceof Error ? err.message : 'Action failed');
                                        return;
                                      }
                                    } else {
                                      setReports((prev) =>
                                        prev.map((rep) =>
                                          rep.id === r.id
                                            ? { ...rep, status: 'archived' }
                                            : rep
                                        )
                                      );
                                      setItems((prev) =>
                                        prev.map((it) =>
                                          it.id === r.itemId
                                            ? { ...it, status: 'archived' }
                                            : it
                                        )
                                      );
                                    }
                                    notify('Post archived');
                                  }}
                                  className="flex-1 min-h-[38px] rounded-xl border border-[#FECACA] text-xs font-semibold text-[#B91C1C]"
                                >
                                  Archive Post
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                )}

                {secTab === 'inventory' && (
                  <div className="space-y-2.5">
                    {items
                      .filter(
                        (i) => i.heldBySecurity && i.status === 'active'
                      )
                      .map((item) => (
                        <button
                          key={item.id}
                          onClick={() => openItem(item.id)}
                          className="w-full bg-white border border-[#E5E7EB] rounded-2xl p-3 flex gap-3 text-left"
                        >
                          <ItemThumb src={item.photo} alt={item.title} />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <span className="self-start text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1B2A4A]">
                              {item.securityRef || 'Security Desk'}
                            </span>
                            <div className="text-[15px] font-semibold text-[#111827] truncate">
                              {item.title}
                            </div>
                            <div className="text-xs text-[#4B5563]">
                              {item.spot}
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Bottom Tab Bar */}
          {showBottomTabs && (
            <nav className="bg-white border-t border-[#E5E7EB] grid grid-cols-5 items-center py-1.5 px-1 shrink-0">
              <button
                onClick={() => navigate('feed')}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                  screen === 'feed'
                    ? 'text-[#1B2A4A] font-semibold'
                    : 'text-[#4B5563] font-medium'
                }`}
              >
                <Home className="w-5 h-5" />
                <span>Feed</span>
              </button>
              <button
                onClick={() => navigate('search')}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                  screen === 'search'
                    ? 'text-[#1B2A4A] font-semibold'
                    : 'text-[#4B5563] font-medium'
                }`}
              >
                <Search className="w-5 h-5" />
                <span>Search</span>
              </button>
              <button
                onClick={() => navigate('post')}
                className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#1B2A4A]"
              >
                <div className="w-11 h-8 rounded-xl bg-[#F59E0B] text-[#111C33] grid place-items-center">
                  <Plus className="w-5 h-5" />
                </div>
                <span>Post</span>
              </button>
              <button
                onClick={() => navigate('inbox')}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[11px] relative ${
                  screen === 'inbox'
                    ? 'text-[#1B2A4A] font-semibold'
                    : 'text-[#4B5563] font-medium'
                }`}
              >
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-4 min-w-[16px] h-4 px-1 rounded-full bg-[#F59E0B] text-[#111C33] text-[10px] font-bold grid place-items-center">
                    {unreadCount}
                  </span>
                )}
                <MessageSquare className="w-5 h-5" />
                <span>Messages</span>
              </button>
              <button
                onClick={() => navigate('profile')}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                  screen === 'profile'
                    ? 'text-[#1B2A4A] font-semibold'
                    : 'text-[#4B5563] font-medium'
                }`}
              >
                <User className="w-5 h-5" />
                <span>Profile</span>
              </button>
            </nav>
          )}

          {/* Toast */}
          {toast && (
            <div className="absolute bottom-20 left-4 right-4 bg-[#111C33] text-white px-3.5 py-2.5 rounded-xl text-[13px] font-medium flex items-center gap-2 shadow-lg z-50">
              <Check className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{toast}</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
