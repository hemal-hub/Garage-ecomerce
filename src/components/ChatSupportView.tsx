import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import type { SupportChat } from '../types/store';

interface ChatSupportViewProps {
  chat: SupportChat;
  prefilledPrompt?: string;
  onClearPrefill?: () => void;
  onSendMessage: (text: string, topic?: string) => Promise<void>;
}

const QUICK_TOPICS = [
  'আমার বাইকের জন্য সঠিক পার্টস কম্প্যাটিবিলিটি জানতে চাই',
  'আমার অর্ডারের ডেলিভারি স্ট্যাটাস সম্পর্কে জানতে চাই',
  'বিকাশ/নগদ পেমেন্ট ও রিফান্ড সংক্রান্ত সহায়তা প্রয়োজন',
  'ওয়ারেন্টি ক্লেইম ও ৭ দিনের রিটার্ন পলিসি জানতে চাই',
];

export function ChatSupportView({
  chat,
  prefilledPrompt = '',
  onClearPrefill,
  onSendMessage,
}: ChatSupportViewProps) {
  const [messageText, setMessageText] = useState(prefilledPrompt);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (prefilledPrompt) {
      setMessageText(prefilledPrompt);
    }
  }, [prefilledPrompt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await onSendMessage(trimmed);
      setMessageText('');
      onClearPrefill?.();
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Guidance & Quick Topics */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#141619] tracking-tight">
              ইন-অ্যাপ চ্যাট সাপোর্ট
            </h1>
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
              পার্টস ফিটমেন্ট, অর্ডার ট্র্যাকিং বা বিক্রয়োত্তর সেবা—যেকোনো প্রয়োজনে সরাসরি আমাদের টেকনিক্যাল সাপোর্ট টিমের সাথে বাংলায় কথা বলুন।
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <h2 className="text-xs font-semibold text-neutral-500 mb-3">
              দ্রুত প্রশ্ন নির্বাচন করুন
            </h2>
            <div className="space-y-2">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => void onSendMessage(topic, topic)}
                  className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-neutral-700 bg-[#F8F9FA] hover:bg-neutral-100 border border-neutral-200 rounded-lg transition-colors cursor-pointer"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-neutral-200 text-xs text-neutral-600 space-y-1.5">
            <p className="font-semibold text-[#141619] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              ব্যক্তিগত চ্যাট সুরক্ষা
            </p>
            <p className="leading-relaxed">
              আপনার চ্যাট কথোপকথন সম্পূর্ণ ব্যক্তিগত এবং শুধুমাত্র আপনি ও আমাদের অনুমোদিত বিক্রেতা সাপোর্ট টিম দেখতে পারবেন।
            </p>
          </div>
        </div>

        {/* Right Live Chat Window */}
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl flex flex-col h-[600px]">
          {/* Chat Header */}
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#141619] text-white flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#141619]">
                  গতি গ্যারেজ টেকনিক্যাল সাপোর্ট
                </h2>
                <p className="text-xs text-neutral-500">
                  সকাল ৯টা – রাত ১১টা · গড় উত্তর সময় ৫ মিনিট
                  {chat.orderNumber ? ` · অর্ডার ${chat.orderNumber}` : ''}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#15803D]">
              {chat.status === 'open' ? 'সক্রিয় চ্যাট' : 'সমাধানকৃত'}
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#F8F9FA]">
            {chat.messages.map((msg) => {
              const isCustomer = msg.senderRole === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isCustomer ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="text-[11px] text-neutral-500 mb-1 px-1">
                    {msg.senderName}
                  </span>
                  <div
                    className={`max-w-[82%] px-4 py-3 rounded-xl text-sm leading-relaxed ${
                      isCustomer
                        ? 'bg-[#141619] text-white'
                        : 'bg-white border border-neutral-200 text-[#141619]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-neutral-200 bg-white flex items-center gap-3"
          >
            <label htmlFor="support-chat-input" className="sr-only">
              আপনার মেসেজ লিখুন
            </label>
            <input
              id="support-chat-input"
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="আপনার বাইকের মডেল বা পার্টস সম্পর্কে প্রশ্ন লিখুন..."
              className="flex-1 px-4 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
            />
            <button
              type="submit"
              disabled={sending || !messageText.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>পাঠান</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
