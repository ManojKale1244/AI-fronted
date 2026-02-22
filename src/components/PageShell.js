import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VoiceFeedbackLayer from "@/components/VoiceFeedbackLayer";
import GlobalAIVoiceAssistant from "@/components/GlobalAIVoiceAssistant";

export default function PageShell({ children }) {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-white via-white to-emerald-50/60 dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/15">
      <VoiceFeedbackLayer />
      <GlobalAIVoiceAssistant />
      <Navbar />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12">{children}</div>
      <Footer />
    </div>
  );
}
