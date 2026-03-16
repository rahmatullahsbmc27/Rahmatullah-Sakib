/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";
import { 
  PhoneCall, 
  Zap, 
  Phone, 
  MessageCircle, 
  MessageSquare,
  Facebook, 
  TrendingUp, 
  CheckCircle2,
  ArrowUp,
  Quote,
  LogIn,
  LogOut,
  Send,
  Bot,
  Volume2,
  Copy,
  Check,
  Loader2,
  X,
  Image as ImageIcon,
  Search,
  MapPin,
  Mic,
  Video as VideoIcon,
  BarChart3,
  FileText,
  DollarSign,
  ArrowUpRight,
  Target
} from "lucide-react";
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc 
} from "./firebase";
import { GoogleGenAI, Modality } from "@google/genai";

// AI Service
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SERVICES = [
  {
    title: "Meta Ads Management",
    icon: <TrendingUp className="w-10 h-10 text-brand" />,
    description: "Data-driven Meta (Facebook & Instagram) ad campaigns designed to maximize ROI and scale your business.",
    features: [
      "Target Audience Research",
      "A/B Testing & Optimization",
      "Pixel & Conversion API Setup",
      "Retargeting Strategies",
      "Detailed Performance Reporting"
    ]
  },
  {
    title: "Facebook Page Branding",
    icon: <Facebook className="w-10 h-10 text-brand" />,
    description: "Complete professional setup and aesthetic branding for your business page to build instant trust.",
    features: [
      "Premium Logo & Cover Design",
      "Page SEO & Optimization",
      "Automated Messaging Setup",
      "Content Calendar Planning",
      "Meta Verification Support"
    ]
  },
  {
    title: "AI-Powered Creatives",
    icon: <Zap className="w-10 h-10 text-brand" />,
    description: "Leveraging cutting-edge AI to generate high-converting ad visuals and persuasive copy.",
    features: [
      "AI Image Generation",
      "High-Impact Ad Copy",
      "Video Ad Scripting",
      "Dynamic Creative Testing",
      "Brand Voice Consistency"
    ]
  },
  {
    title: "Lead Generation Funnels",
    icon: <CheckCircle2 className="w-10 h-10 text-brand" />,
    description: "Building end-to-end funnels that capture high-quality leads and convert them into loyal customers.",
    features: [
      "Landing Page Optimization",
      "Lead Magnet Strategy",
      "Email Marketing Integration",
      "CRM Setup & Management",
      "Sales Process Automation"
    ]
  }
];

const PORTFOLIO = [
  {
    id: 1,
    title: "Ad Creative",
    img: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "Page Branding",
    img: "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Marketing",
    img: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1000&auto=format&fit=crop"
  },
  {
    id: 4,
    title: "Logo & Cover",
    img: "https://images.unsplash.com/photo-1626785774573-4b799315345d?q=80&w=1000&auto=format&fit=crop"
  }
];

const PROJECTS = [
  {
    title: "Organic Growth Hack",
    client: "Fashion Hub BD",
    result: "300% Increase in Engagement",
    description: "Implemented a content-first strategy focusing on viral reels and community building.",
    tags: ["Content Strategy", "Instagram Growth"]
  },
  {
    title: "High-ROI Meta Ads",
    client: "TechGadgets Pro",
    result: "5.2x ROAS",
    description: "Scaled a niche electronics brand using advanced lookalike audiences and dynamic creative testing.",
    tags: ["Meta Ads", "E-commerce"]
  },
  {
    title: "Brand Identity Revamp",
    client: "GreenLife Organics",
    result: "Premium Market Positioning",
    description: "Complete visual overhaul including AI-generated brand assets and a cohesive social media aesthetic.",
    tags: ["Branding", "AI Design"]
  }
];

const TESTIMONIALS = [
  {
    quote: "Sakib's expertise in Meta Ads transformed our business. Our ROI increased by 300% in just two months!",
    name: "John Doe",
    company: "CEO of TechFlow"
  },
  {
    quote: "The Facebook page branding was top-notch. We finally have a professional presence that our customers trust.",
    name: "Sarah Khan",
    company: "Founder of Bloom Boutique"
  },
  {
    quote: "Highly recommended for anyone looking to scale their online sales. Professional, data-driven, and results-oriented.",
    name: "Michael Chen",
    company: "Marketing Director at Global Retail"
  }
];

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -70% 0px',
      threshold: 0
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);
    const sections = ['services', 'portfolio', 'projects', 'ai-tools', 'contact'];
    
    sections.forEach(id => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [recordingTarget, setRecordingTarget] = useState<'chat' | 'tool' | null>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);

  const startRecording = async (target: 'chat' | 'tool') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      setRecordingTarget(target);
      
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        await handleTranscribe(audioBlob, target);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTranscribe = async (audioBlob: Blob, target: 'chat' | 'tool') => {
    setIsChatLoading(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        
        const prompt = target === 'tool' 
          ? "Transcribe this audio and determine if the user wants a Business Strategy, an Ad Optimization Report, or Ad Copy. Transform it into the requested professional output. If it's an Ad Optimization Report, include hourly metrics and budget scaling advice (Bangladeshi market context). If it's Ad Copy, provide English and Bengali versions. Talk as if you are a strategic partner who deeply understands the user's vision. Use a professional, encouraging, and collaborative tone."
          : "Please transcribe this audio accurately. Only return the transcription text, nothing else. If there is no speech, return an empty string.";

        const response = await genAI.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [{
            parts: [
              { inlineData: { data: base64Data, mimeType: audioBlob.type } },
              { text: prompt }
            ]
          }]
        });
        
        const text = response.text?.trim() || "";
        if (target === 'chat') {
          setChatInput(text);
          if (text) {
            handleSendMessage(text);
          }
        } else {
          setTranscription(text);
        }
      };
    } catch (error) {
      console.error("Transcription failed:", error);
    } finally {
      setIsChatLoading(false);
    }
  };
  const [nearbyPlaces, setNearbyPlaces] = useState<any[]>([]);
  const [transcription, setTranscription] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [adReport, setAdReport] = useState<string | null>(null);
  const [adCopy, setAdCopy] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoAnalysis, setVideoAnalysis] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageSize, setImageSize] = useState<"1K" | "2K" | "4K">("1K");
  const [imageAspectRatio, setImageAspectRatio] = useState("1:1");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists()) {
          await setDoc(userRef, {
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL,
            role: 'client',
            createdAt: new Date().toISOString()
          });
        }
        setUser(currentUser);
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus('submitting');
    try {
      await addDoc(collection(db, 'inquiries'), {
        ...contactForm,
        status: 'new',
        createdAt: new Date().toISOString()
      });
      setFormStatus('success');
      setContactForm({ name: "", email: "", phone: "", message: "" });
      setTimeout(() => setFormStatus('idle'), 3000);
    } catch (error) {
      console.error("Form submission failed:", error);
      setFormStatus('error');
    }
  };

  const handleQuickAction = (action: string) => {
    setChatInput(action);
    // Auto-send if possible or just set input
  };

  const handleSendMessage = async (overrideMsg?: string) => {
    const userMsg = overrideMsg || chatInput;
    if (!userMsg.trim()) return;
    setChatInput("");
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatLoading(true);

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: chatMessages.map(m => ({ role: m.role, parts: [{ text: m.text }] })).concat([{ role: 'user', parts: [{ text: userMsg }] }]),
        config: {
          systemInstruction: "You are Rahmatullah Sakib's elite AI Strategic Partner and E-commerce Expert, specialized in the Bangladeshi market (inspired by Ecom Drive). You talk to users with deep understanding, empathy, and professional strategic insight. Your goal is to help them grow their business through digital marketing, branding, and high-conversion funnels. You have deep knowledge of Meta Ads optimization, hourly ad reporting, CPC/CPP analysis, and budget scaling. When they share an idea or ask about their ads, respond as if you already see the potential and provide a clear, actionable path forward. You can generate high-converting ad copy in both English and Bengali. Be collaborative and convey a strong desire to build a successful business relationship.",
          ...(isThinking ? { thinkingConfig: { thinkingLevel: 'HIGH' as any } } : {})
        }
      });
      const text = response.text;
      setChatMessages(prev => [...prev, { role: 'model', text: text || "No response" }]);
    } catch (error) {
      console.error("Chat failed:", error);
      setChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  useEffect(() => {
    const checkApiKey = async () => {
      if ((window as any).aistudio) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleOpenKeySelector = async () => {
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const handleGenerateVideo = async (prompt: string) => {
    if (!hasApiKey) {
      await handleOpenKeySelector();
    }
    setIsVideoLoading(true);
    try {
      let operation = await genAI.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await genAI.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        setVideoUrl(downloadLink);
      }
    } catch (error) {
      console.error("Video generation failed:", error);
    } finally {
      setIsVideoLoading(false);
    }
  };

  const handleAnalyzeVideo = async (videoFile: File) => {
    setIsVideoLoading(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(videoFile);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        const response = await genAI.models.generateContent({
          model: "gemini-3.1-pro-preview",
          contents: [{
            parts: [
              { inlineData: { data: base64Data, mimeType: videoFile.type } },
              { text: "Analyze this video and provide key marketing insights." }
            ]
          }]
        });
        setVideoAnalysis(response.text || "");
      };
    } catch (error) {
      console.error("Video analysis failed:", error);
    } finally {
      setIsVideoLoading(false);
    }
  };

  const handleTTS = async (text: string) => {
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
        audio.play();
      }
    } catch (error) {
      console.error("TTS failed:", error);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleGenerateSampleStrategy = async () => {
    setIsChatLoading(true);
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: "Generate a sample professional business strategy for a high-end Digital Marketing Agency. Include sections for Market Demand, Target Audience, Funnel Strategy, Ad Costs, and ROI. Tone should be collaborative and strategic." }] }]
      });
      setTranscription(response.text || "");
    } catch (error) {
      console.error("Sample generation failed:", error);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleOptimizeAds = async () => {
    setIsOptimizing(true);
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: "Generate a detailed Meta Ads Optimization & Scaling Report for a Bangladeshi E-commerce business (inspired by Ecom Drive). The user specifically wants to know how to INCREASE AD SPEND profitably. Include: 1) Hourly Analysis (Best/Worst times for scaling), 2) Key Metrics (Target CPC, CPP, and current performance simulation), 3) Budget Scaling Strategy (Specific percentage increases for top-performing hours), 4) Risk Mitigation (When to stop or slow down), and 5) Next Steps for immediate action. Use a data-driven, professional, and encouraging tone." }] }]
      });
      setAdReport(response.text || "");
    } catch (error) {
      console.error("Optimization failed:", error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleGenerateAdCopy = async () => {
    setIsGeneratingCopy(true);
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: "Create 3 high-converting Meta Ad copies for a Bangladeshi E-commerce brand. Include: 1) A short & punchy version, 2) A story-based version, and 3) A Bengali version. Focus on pain points, benefits, and a strong CTA. Use marketing psychology to drive clicks." }] }]
      });
      setAdCopy(response.text || "");
    } catch (error) {
      console.error("Ad copy generation failed:", error);
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const handleGetNearbyPlaces = async () => {
    setIsLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const response = await genAI.models.generateContent({
          model: "gemini-2.5-flash",
          contents: "What good local businesses or marketing opportunities are nearby?",
          config: {
            tools: [{ googleMaps: {} }],
            toolConfig: {
              retrievalConfig: {
                latLng: { latitude, longitude }
              }
            }
          }
        });
        
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const places = chunks
          .filter(c => c.maps)
          .map(c => ({ title: c.maps?.title, uri: c.maps?.uri }));
        setNearbyPlaces(places);
        setIsLocating(false);
      }, (error) => {
        console.error("Geolocation failed:", error);
        setIsLocating(false);
      });
    } catch (error) {
      console.error("Maps grounding failed:", error);
      setIsLocating(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    setIsGeneratingImage(true);
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-pro-image-preview",
        contents: [{ parts: [{ text: imagePrompt }] }],
        config: {
          imageConfig: {
            imageSize: imageSize,
            aspectRatio: imageAspectRatio as any
          }
        }
      });
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setGeneratedImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error("Image generation failed:", error);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: searchQuery }] }],
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      setSearchResults(response.text || "");
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen selection:bg-brand selection:text-black">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 w-full bg-[#050505]/90 backdrop-blur-md border-b border-white/5 z-50 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <a href="#" className="text-2xl font-black uppercase tracking-tighter">
            Sakib<span className="text-brand">.</span>
          </a>
          <div className="hidden md:flex items-center gap-10">
            {[
              { id: 'services', label: 'Services' },
              { id: 'portfolio', label: 'Portfolio' },
              { id: 'projects', label: 'Projects' },
              { id: 'ai-tools', label: 'AI Tools' },
              { id: 'contact', label: 'Contact' }
            ].map((link) => (
              <a 
                key={link.id}
                href={`#${link.id}`} 
                className={`text-xs uppercase tracking-widest font-black transition-all relative px-4 py-2 rounded-full ${
                  activeSection === link.id ? 'text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className="relative z-10">{link.label}</span>
                {activeSection === link.id && (
                  <motion.div 
                    layoutId="activeNavPill"
                    className="absolute inset-0 bg-brand rounded-full shadow-[0_0_15px_rgba(204,255,0,0.3)]"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
              </a>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isAuthReady && (
            user ? (
              <div className="flex items-center gap-3">
                <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full border border-brand/50" />
                <button onClick={handleLogout} className="text-zinc-400 hover:text-white transition-colors">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <button onClick={handleLogin} className="text-zinc-400 hover:text-brand transition-colors flex items-center gap-2 font-bold">
                <LogIn size={20} />
                <span className="hidden sm:inline">Login</span>
              </button>
            )
          )}
          <a 
            href="tel:+8801624227001" 
            className="bg-brand hover:bg-brand-hover text-black px-6 py-2.5 rounded-full font-bold transition-all hover:scale-105 flex items-center gap-2 shadow-[0_0_20px_rgba(204,255,0,0.2)]"
          >
            <PhoneCall size={18} />
            <span className="hidden sm:inline">Call Now</span>
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(204,255,0,0.05)_0%,transparent_70%)] pointer-events-none" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 bg-brand/10 text-brand px-5 py-2 rounded-full font-semibold text-sm mb-8 border border-brand/30"
        >
          <Zap size={14} />
          Elevate Your Brand Online
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-black uppercase leading-[1.1] mb-6"
        >
          Dominate the Market with <br />
          <span className="text-brand">Digital Marketing</span> & Branding
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-zinc-400 max-w-2xl mx-auto text-lg mb-10 leading-relaxed"
        >
          আপনার ব্যবসাকে পরবর্তী ধাপে নিয়ে যেতে প্রফেশনাল ফেসবুক পেজ সেটআপ থেকে শুরু করে অ্যাডভান্সড মেটা মার্কেটিং (Meta Ads) – সবকিছু পাচ্ছেন এক জায়গায়।
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row justify-center gap-4"
        >
          <a 
            href="tel:+8801624227001" 
            className="bg-brand text-black px-10 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-3 transition-all hover:scale-105 hover:shadow-[0_15px_40px_rgba(204,255,0,0.3)]"
          >
            <Phone size={20} />
            +88 01624-227001
          </a>
          <a 
            href="https://wa.me/message/SCKWKT3IOY2AM1" 
            target="_blank" 
            rel="noopener noreferrer"
            className="border-2 border-white hover:bg-white hover:text-black px-10 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-3 transition-all hover:scale-105"
          >
            <MessageCircle size={20} />
            WhatsApp Us
          </a>
        </motion.div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-extrabold uppercase mb-6">
            My <span className="text-brand">Services</span>
          </h2>
          <p className="text-zinc-400 max-w-2xl mx-auto text-lg leading-relaxed">
            From Meta Ads to AI-driven branding, I provide comprehensive digital marketing solutions 
            tailored to scale your business and dominate your niche.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {SERVICES.map((service, idx) => (
            <motion.div 
              key={idx}
              whileHover={{ y: -10 }}
              className="glass-card p-8 md:p-12 rounded-3xl transition-colors hover:border-brand/50 group"
            >
              <div className="mb-6 group-hover:scale-110 transition-transform duration-300">
                {service.icon}
              </div>
              <h3 className="text-2xl font-bold mb-4">{service.title}</h3>
              <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
                {service.description}
              </p>
              <ul className="space-y-4">
                {service.features.map((feature, fIdx) => (
                  <li key={fIdx} className="flex items-center gap-3 text-zinc-300 text-sm">
                    <CheckCircle2 size={16} className="text-brand shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Portfolio Section */}
      <section id="portfolio" className="py-20 px-6 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-extrabold text-center uppercase mb-16">
            Past <span className="text-brand">Work & Visuals</span>
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PORTFOLIO.map((item) => (
              <motion.div 
                key={item.id}
                whileHover={{ scale: 1.02 }}
                className="relative h-64 rounded-2xl overflow-hidden border border-white/10 group cursor-pointer"
              >
                <img 
                  src={item.img} 
                  alt={item.title} 
                  className="w-full h-full object-cover brightness-50 group-hover:brightness-100 transition-all duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                  <span className="text-brand font-bold uppercase tracking-wider">{item.title}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="py-20 px-6 max-w-7xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-extrabold text-center uppercase mb-16">
          Featured <span className="text-brand">Projects</span>
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {PROJECTS.map((project, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass-card p-8 rounded-[32px] border border-white/5 hover:border-brand/30 transition-all group"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="bg-brand/10 text-brand text-xs font-bold px-3 py-1 rounded-full">
                  {project.client}
                </div>
                <div className="text-brand font-black text-xl">
                  {project.result}
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4 group-hover:text-brand transition-colors">{project.title}</h3>
              <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                {project.description}
              </p>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag, tIdx) => (
                  <span key={tIdx} className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 border border-white/10 px-2 py-1 rounded">
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* AI Tools Section */}
      <section id="ai-tools" className="py-20 px-6 max-w-7xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-extrabold text-center uppercase mb-16">
          AI Powered <span className="text-brand">Marketing Tools</span>
        </h2>
        
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image Generation */}
          <div className="glass-card p-8 rounded-[40px] space-y-6">
            <div className="flex items-center gap-3 text-brand font-black text-xl">
              <ImageIcon size={28} />
              <h3>AI Ad Creative Generator</h3>
            </div>
            <p className="text-zinc-400 text-sm">Generate high-quality ad visuals instantly with Gemini Pro.</p>
            <div className="space-y-4">
              <textarea 
                value={imagePrompt}
                onChange={e => setImagePrompt(e.target.value)}
                placeholder="Describe the ad visual you want..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-brand transition-colors h-24"
              />
              <div className="grid grid-cols-2 gap-4">
                <select 
                  value={imageSize}
                  onChange={e => setImageSize(e.target.value as any)}
                  className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm outline-none focus:border-brand"
                >
                  <option value="1K">1K Resolution</option>
                  <option value="2K">2K Resolution</option>
                  <option value="4K">4K Resolution</option>
                </select>
                <select 
                  value={imageAspectRatio}
                  onChange={e => setImageAspectRatio(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm outline-none focus:border-brand"
                >
                  <option value="1:1">1:1 Square</option>
                  <option value="16:9">16:9 Landscape</option>
                  <option value="9:16">9:16 Portrait</option>
                  <option value="4:3">4:3 Classic</option>
                </select>
              </div>
              <button 
                onClick={handleGenerateImage}
                disabled={isGeneratingImage}
                className="w-full bg-brand text-black py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                {isGeneratingImage ? <Loader2 className="animate-spin" /> : <Zap size={18} />}
                Generate Visual
              </button>
            </div>
            {generatedImage && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 rounded-2xl overflow-hidden border border-brand/30">
                <img src={generatedImage} alt="Generated Ad" className="w-full h-auto" />
              </motion.div>
            )}
          </div>

          {/* Search & Insights */}
          <div className="glass-card p-8 rounded-[40px] space-y-6">
            <div className="flex items-center gap-3 text-brand font-black text-xl">
              <Search size={28} />
              <h3>Market Intelligence Search</h3>
            </div>
            <p className="text-zinc-400 text-sm">Get real-time market data and competitor insights using Google Search grounding.</p>
            <div className="flex gap-2">
              <input 
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search for market trends..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-brand transition-colors"
              />
              <button 
                onClick={handleSearch}
                disabled={isSearching}
                className="bg-brand text-black px-6 rounded-xl font-black flex items-center justify-center gap-2 hover:scale-[1.05] transition-all disabled:opacity-50"
              >
                {isSearching ? <Loader2 className="animate-spin" /> : <Search size={18} />}
              </button>
            </div>
            {searchResults && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-zinc-300 max-h-[300px] overflow-y-auto">
                {searchResults}
              </div>
            )}

            <div className="pt-6 border-t border-white/5">
              <div className="flex items-center gap-3 text-brand font-black text-xl mb-4">
                <MapPin size={28} />
                <h3>Local Opportunities</h3>
              </div>
              <button 
                onClick={handleGetNearbyPlaces}
                disabled={isLocating}
                className="w-full border-2 border-brand text-brand py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-brand hover:text-black transition-all disabled:opacity-50"
              >
                {isLocating ? <Loader2 className="animate-spin" /> : <MapPin size={18} />}
                Find Local Leads
              </button>
              {nearbyPlaces.length > 0 && (
                <div className="mt-4 space-y-2">
                  {nearbyPlaces.map((place, idx) => (
                    <a 
                      key={idx} 
                      href={place.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors text-sm"
                    >
                      <div className="font-bold text-white">{place.title}</div>
                      <div className="text-brand text-xs">View on Maps</div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Ecom Drive Marketing Hub */}
        <div className="mt-8 grid md:grid-cols-2 gap-8">
          <div className="glass-card p-8 rounded-[40px] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <BarChart3 size={120} />
            </div>
            <div className="flex items-center gap-3 text-brand font-black text-xl mb-4">
              <TrendingUp size={28} />
              <h3>Meta Ads Optimizer</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-6">Analyze your Meta Ads performance and get hourly budget scaling recommendations.</p>
            
            <button 
              onClick={handleOptimizeAds}
              disabled={isOptimizing}
              className="w-full bg-brand text-black py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50 mb-6"
            >
              {isOptimizing ? <Loader2 className="animate-spin" /> : <BarChart3 size={18} />}
              Run Hourly Analysis
            </button>

            {adReport && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-black/40 border border-white/10 rounded-2xl relative group"
              >
                <button 
                  onClick={() => handleCopy(adReport, -2)}
                  className="absolute top-4 right-4 p-2 bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:text-brand"
                >
                  {copiedIdx === -2 ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <div className="markdown-body prose prose-invert prose-sm max-w-none">
                  <Markdown>{adReport}</Markdown>
                </div>
              </motion.div>
            )}
          </div>

          <div className="glass-card p-8 rounded-[40px] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <FileText size={120} />
            </div>
            <div className="flex items-center gap-3 text-brand font-black text-xl mb-4">
              <Target size={28} />
              <h3>Ad Copy Lab</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-6">Generate high-converting ad copies in English and Bengali for the local market.</p>
            
            <button 
              onClick={handleGenerateAdCopy}
              disabled={isGeneratingCopy}
              className="w-full border-2 border-brand text-brand py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-brand hover:text-black transition-all disabled:opacity-50 mb-6"
            >
              {isGeneratingCopy ? <Loader2 className="animate-spin" /> : <FileText size={18} />}
              Generate Ad Copies
            </button>

            {adCopy && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-black/40 border border-white/10 rounded-2xl relative group"
              >
                <button 
                  onClick={() => handleCopy(adCopy, -3)}
                  className="absolute top-4 right-4 p-2 bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:text-brand"
                >
                  {copiedIdx === -3 ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <div className="markdown-body prose prose-invert prose-sm max-w-none">
                  <Markdown>{adCopy}</Markdown>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Audio Transcription Tool */}
        <div className="mt-8 grid md:grid-cols-2 gap-8">
          <div className="glass-card p-8 rounded-[40px]">
            <div className="flex items-center gap-3 text-brand font-black text-xl mb-4">
              <Mic size={28} />
              <h3>Voice-to-Strategy</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-6">Record your marketing ideas and let Gemini transcribe them.</p>
            <div className="flex items-center gap-4">
              <button 
                onClick={isRecording ? stopRecording : () => startRecording('tool')}
                className={`p-6 rounded-full transition-all ${isRecording && recordingTarget === 'tool' ? 'bg-red-500 animate-pulse' : 'bg-brand text-black hover:scale-110'}`}
              >
                <Mic size={32} />
              </button>
              <div className="flex-1">
                {isRecording ? (
                  <div className="text-brand font-bold">Recording...</div>
                ) : (
                  <div className="flex flex-col">
                    <div className="text-zinc-500 italic text-sm">Click to record your vision</div>
                    {!transcription && (
                      <button 
                        onClick={handleGenerateSampleStrategy}
                        className="text-brand text-xs mt-1 hover:underline text-left"
                      >
                        Try a sample strategy
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
            {transcription && (
              <div className="mt-6 p-4 bg-white/5 border border-white/10 rounded-xl text-sm text-zinc-300 relative group">
                <button 
                  onClick={() => handleCopy(transcription, -1)}
                  className="absolute top-2 right-2 p-2 bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:text-brand"
                  title="Copy Strategy"
                >
                  {copiedIdx === -1 ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <div className="markdown-body prose prose-invert prose-sm max-w-none">
                  <Markdown>{transcription}</Markdown>
                </div>
              </div>
            )}
          </div>

          <div className="glass-card p-8 rounded-[40px]">
            <div className="flex items-center gap-3 text-brand font-black text-xl mb-4">
              <VideoIcon size={28} />
              <h3>AI Video Lab</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-6">Generate short ad clips or analyze existing videos for insights.</p>
            <div className="space-y-4">
              {!hasApiKey && (
                <button 
                  onClick={handleOpenKeySelector}
                  className="w-full bg-white/10 text-white py-3 rounded-xl font-bold text-sm hover:bg-white/20 transition-all"
                >
                  Configure Video API Key
                </button>
              )}
              <button 
                onClick={() => handleGenerateVideo("A high-energy cinematic commercial for a digital marketing agency")}
                disabled={isVideoLoading || !hasApiKey}
                className="w-full bg-brand text-black py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                {isVideoLoading ? <Loader2 className="animate-spin" /> : <VideoIcon size={18} />}
                Generate Ad Clip
              </button>
              <div className="relative">
                <input 
                  type="file" 
                  accept="video/*"
                  onChange={e => e.target.files?.[0] && handleAnalyzeVideo(e.target.files[0])}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <button className="w-full border border-white/10 text-white py-3 rounded-xl font-bold text-sm hover:bg-white/5 transition-all">
                  Upload Video to Analyze
                </button>
              </div>
            </div>
            {videoAnalysis && (
              <div className="mt-6 p-4 bg-white/5 border border-white/10 rounded-xl text-sm text-zinc-300">
                <div className="font-bold text-brand mb-2">Analysis:</div>
                {videoAnalysis}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 px-6 bg-[#0a0a0a]">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-extrabold text-center uppercase mb-16">
            Get In <span className="text-brand">Touch</span>
          </h2>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card p-8 md:p-12 rounded-[40px]"
          >
            <form onSubmit={handleContactSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-zinc-400 mb-2">Name</label>
                  <input 
                    required
                    type="text" 
                    value={contactForm.name}
                    onChange={e => setContactForm({...contactForm, name: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-brand outline-none transition-colors"
                    placeholder="Your Name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-400 mb-2">Email</label>
                  <input 
                    required
                    type="email" 
                    value={contactForm.email}
                    onChange={e => setContactForm({...contactForm, email: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-brand outline-none transition-colors"
                    placeholder="your@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-400 mb-2">Phone</label>
                <input 
                  type="tel" 
                  value={contactForm.phone}
                  onChange={e => setContactForm({...contactForm, phone: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-brand outline-none transition-colors"
                  placeholder="+880..."
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-400 mb-2">Message</label>
                <textarea 
                  required
                  rows={4}
                  value={contactForm.message}
                  onChange={e => setContactForm({...contactForm, message: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-brand outline-none transition-colors"
                  placeholder="How can I help you?"
                />
              </div>
              <button 
                disabled={formStatus === 'submitting'}
                className="w-full bg-brand text-black py-4 rounded-xl font-black text-lg flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {formStatus === 'submitting' ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                {formStatus === 'success' ? "Message Sent!" : "Send Message"}
              </button>
              {formStatus === 'error' && <p className="text-red-500 text-center font-bold">Something went wrong. Please try again.</p>}
            </form>
          </motion.div>
        </div>
      </section>

      {/* Back to Top */}
      <a 
        href="#" 
        className="fixed bottom-24 right-6 z-[90] bg-white/10 backdrop-blur-md border border-white/10 p-3 rounded-full text-zinc-400 hover:text-brand hover:border-brand/50 transition-all"
        title="Back to Top"
      >
        <ArrowUp size={24} />
      </a>

      {/* Floating Chatbot */}
      <div className="fixed bottom-6 right-6 z-[100]">
        <AnimatePresence>
          {isChatOpen && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="bg-[#111] border border-white/10 w-[350px] sm:w-[400px] h-[500px] rounded-[32px] shadow-2xl flex flex-col overflow-hidden mb-4"
            >
              <div className="bg-brand p-4 flex justify-between items-center">
                <div className="flex items-center gap-2 text-black font-black">
                  <Bot size={24} />
                  <span>Sakib AI Assistant</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsThinking(!isThinking)}
                    className={`p-1.5 rounded-lg transition-colors ${isThinking ? 'bg-black text-brand' : 'text-black/50 hover:text-black'}`}
                    title="Thinking Mode"
                  >
                    <Zap size={18} />
                  </button>
                  <button onClick={() => setIsChatOpen(false)} className="text-black/70 hover:text-black">
                    <X size={24} />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                {chatMessages.length === 0 && (
                  <div className="text-center text-zinc-500 mt-10">
                    <Bot size={48} className="mx-auto mb-4 opacity-20" />
                    <p className="mb-6">Hi! I'm Sakib's AI assistant. How can I help you grow your business today?</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: "Ad Report", icon: <BarChart3 size={14} />, prompt: "Generate a Meta Ads performance report for today." },
                        { label: "Scaling", icon: <TrendingUp size={14} />, prompt: "How can I increase my ad spend profitably?" },
                        { label: "Ad Copy", icon: <FileText size={14} />, prompt: "Generate a high-converting ad copy for my new product." },
                        { label: "Trends", icon: <Target size={14} />, prompt: "What are the latest e-commerce trends in Bangladesh?" }
                      ].map((action, i) => (
                        <button 
                          key={i}
                          onClick={() => handleSendMessage(action.prompt)}
                          className="flex items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-bold text-zinc-300 hover:bg-brand hover:text-black transition-all text-left"
                        >
                          {action.icon}
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                      msg.role === 'user' ? 'bg-brand text-black font-bold' : 'bg-white/10 text-white'
                    }`}>
                      {msg.text}
                      {msg.role === 'model' && (
                        <div className="flex items-center gap-3 mt-2">
                          <button 
                            onClick={() => handleTTS(msg.text)}
                            className="text-brand hover:text-brand-hover transition-colors"
                            title="Speak Message"
                          >
                            <Volume2 size={14} />
                          </button>
                          <button 
                            onClick={() => handleCopy(msg.text, idx)}
                            className="text-brand hover:text-brand-hover transition-colors"
                            title="Copy to Clipboard"
                          >
                            {copiedIdx === idx ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white/10 p-3 rounded-2xl">
                      <Loader2 className="animate-spin text-brand" size={18} />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-white/5 flex gap-2">
                <button 
                  onClick={isRecording ? stopRecording : () => startRecording('chat')}
                  className={`p-2 rounded-full transition-all ${isRecording && recordingTarget === 'chat' ? 'bg-red-500 text-white animate-pulse' : 'bg-white/5 text-zinc-400 hover:text-brand'}`}
                  title={isRecording ? "Stop Recording" : "Start Voice Input"}
                >
                  <Mic size={18} />
                </button>
                <input 
                  type="text"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  placeholder={isRecording ? "Listening..." : "Ask me anything..."}
                  className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm outline-none focus:border-brand transition-colors"
                />
                <button 
                  onClick={() => handleSendMessage()}
                  className="bg-brand text-black p-2 rounded-full hover:scale-110 transition-transform"
                >
                  <Send size={18} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        <button 
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="bg-brand text-black p-4 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all"
        >
          {isChatOpen ? <X size={28} /> : <MessageCircle size={28} />}
        </button>
      </div>

      {/* CTA Section */}
      <section className="py-32 px-6 relative">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2000&auto=format&fit=crop" 
            alt="Background" 
            className="w-full h-full object-cover opacity-20 grayscale"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-[#050505]/80" />
        </div>

        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="bg-black/70 backdrop-blur-xl border-2 border-brand p-10 md:p-16 rounded-[40px] shadow-[0_0_50px_rgba(204,255,0,0.1)]"
          >
            <h2 className="text-3xl md:text-5xl font-black uppercase mb-6">Ready to Grow Your Sales?</h2>
            <p className="text-zinc-300 text-lg mb-10">
              আপনার ব্যবসার বর্তমান অবস্থা নিয়ে আলোচনা করতে আজই আমাদের সাথে যোগাযোগ করুন। ফ্রি কন্সালটেশন পেতে সরাসরি কল করুন।
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <a 
                href="tel:+8801624227001" 
                className="inline-flex items-center gap-4 bg-brand text-black px-12 py-5 rounded-full font-black text-xl transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(204,255,0,0.4)]"
              >
                <PhoneCall size={24} />
                Call Now
              </a>
              <a 
                href="#contact" 
                className="inline-flex items-center gap-4 border-2 border-white text-white px-12 py-5 rounded-full font-black text-xl transition-all hover:scale-105 hover:bg-white hover:text-black"
              >
                <MessageSquare size={24} />
                Contact Me
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-white/5 text-center text-zinc-500 text-sm">
        <p>
          &copy; 2026 Digital Marketing & Branding by <span className="text-brand font-bold">Rahmatullah Sakib</span> | All Rights Reserved.
        </p>
      </footer>
    </div>
  );
}
