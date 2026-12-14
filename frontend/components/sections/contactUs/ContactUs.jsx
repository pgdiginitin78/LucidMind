"use client";
import { yupResolver } from "@hookform/resolvers/yup";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2, Send, X } from "lucide-react";
import { Suspense, lazy, useEffect, useMemo, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { API_BASE_URL } from "@/src/config/api";
import { usePageReady } from "../../transitions/PageTransitionContext";
import { trackContactFormSuccess } from "@/lib/analytics";

const Spline = lazy(() => import("@splinetool/react-spline"));

const TEAL = "#00C4B4";
const BLUE = "#2563EB";
const INK = "#050B18";

const contactSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .required("Full name is required"),
  email: yup
    .string()
    .trim()
    .email("Please enter a valid email address")
    .required("Email is required"),
  phone: yup
    .string()
    .trim()
    .matches(/^(\+?\d[\d\s\-().]{7,19})?$/, "Enter a valid phone number")
    .optional(),
  company: yup.string().trim().optional(),
  subject: yup
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .required("Subject is required"),
  message: yup
    .string()
    .trim()
    .min(20, "Message must be at least 20 characters")
    .required("Message is required"),
  // Frontend-only consent fields (never sent to the backend)
  consent: yup
    .boolean()
    .oneOf([true], "Please provide your consent to proceed"),
  newsletter: yup.boolean().optional(),
});

function useInViewOnce() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, inView];
}

function FloatingParticles() {
  const particles = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        id: i,
        x: ((i * 37 + 13) % 95) + 2,
        y: ((i * 23 + 7) % 90) + 5,
        size: (i % 3) + 1.2,
        color: i % 2 === 0 ? TEAL : BLUE,
        duration: 6 + (i % 4) * 2,
        delay: (i * 0.6) % 3,
      })),
    [],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full opacity-20"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            willChange: "transform",
            animation: `floatParticle ${p.duration}s ${p.delay}s ease-in-out infinite alternate`,
          }}
        />
      ))}
      <style>{`
        @keyframes floatParticle {
          from { transform: translate(0, 0); }
          to   { transform: translate(8px, 18px); }
        }
      `}</style>
    </div>
  );
}

function SplineRobot() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative flex h-full min-h-[380px] w-full justify-center md:min-h-[360px] lg:min-h-[460px]">
      {loaded && (
        <div
          className="pointer-events-none absolute left-2 top-2 z-20 h-16 w-32 rounded-tl-xl sm:left-4 sm:top-5 sm:h-24 sm:w-56 lg:h-28 lg:w-72"
          style={{
            background: `radial-gradient(ellipse 100% 100% at 0% 0%, ${INK} 0%, ${INK} 40%, transparent 95%)`,
          }}
        />
      )}
      {!loaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
          <Loader2 size={26} style={{ color: TEAL }} className="animate-spin" />
          <p className="text-[10px] uppercase tracking-widest text-white/30 sm:text-[11px]">
            Loading…
          </p>
        </div>
      )}
      <Suspense fallback={null}>
        <Spline
          scene="https://prod.spline.design/O6QHaPXYUJcZmBha/scene.splinecode"
          onLoad={() => setLoaded(true)}
          style={{
            width: "100%",
            height: "100%",
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.9s ease",
          }}
        />
      </Suspense>
      {loaded && (
        <div
          className="pointer-events-none absolute bottom-2 right-10 z-20 h-16 w-32 rounded-br-lg sm:bottom-5 sm:right-4 sm:h-24 sm:w-56 lg:h-32 lg:w-80"
          style={{
            background: `radial-gradient(ellipse 100% 100% at 100% 100%, ${INK} 0%, ${INK} 45%, transparent 95%)`,
          }}
        />
      )}
    </div>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        className="text-[10px] font-semibold uppercase tracking-widest sm:text-[11px]"
        style={{ color: "rgba(255,255,255,0.38)" }}
      >
        {label} {required && "*"}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
}

function FullScreenLoader({ isVisible }) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B18]/80 backdrop-blur-sm"
        >
          <div className="flex flex-col items-center gap-4">
            <Loader2
              size={40}
              className="animate-spin"
              style={{ color: TEAL }}
            />
            <p className="body-text tracking-widest text-white/70 uppercase">
              Sending Message...
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function ContactUs() {
  const { setReady } = usePageReady();
  const [status, setStatus] = useState("idle");
  const [focusedField, setFocusedField] = useState(null);
  const [headerRef, headerInView] = useInViewOnce();
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    type: "success",
    title: "",
    message: "",
  });

  useEffect(() => {
    setReady(true);
  }, [setReady]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      subject: "",
      message: "",
      consent: false,
      newsletter: false,
    },
  });

  const onSubmitHandler = async (data) => {
    const payload = {
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      company: data.company || null,
      subject: data.subject,
      message: data.message,
      submittedAt: new Date().toISOString(),
      source: "contact-us-page",
    };

    console.log("Contact form payload →", payload);
    setStatus("loading");

    try {
      const response = await fetch(`${API_BASE_URL}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      setStatus("idle");

      if (result.success) {
        trackContactFormSuccess({
          source: "contact-us-page",
          subject: data.subject || "general",
        });

        reset({
          name: "",
          email: "",
          phone: "",
          company: "",
          subject: "",
          message: "",
          consent: false,
          newsletter: false,
        });
        setModalConfig({
          isOpen: true,
          type: "success",
          title: "Message Sent!",
          message:
            result.message ||
            "Thank you for reaching out. We will get back to you soon.",
        });
      } else {
        console.error("Error from backend:", result.message);
        setModalConfig({
          isOpen: true,
          type: "error",
          title: "Failed to Send",
          message:
            result.message ||
            "There was an issue sending your message. Please try again later.",
        });
      }
    } catch (error) {
      console.error("Network error:", error);
      setStatus("idle");
      setModalConfig({
        isOpen: true,
        type: "error",
        title: "Network Error",
        message:
          "Failed to reach the server. Please check your internet connection and try again.",
      });
    }
  };

  const inputStyle = (field) => ({
    background:
      focusedField === field
        ? "rgba(255,255,255,0.07)"
        : "rgba(255,255,255,0.03)",
    border: `1.5px solid ${
      errors[field]
        ? "#ef4444"
        : focusedField === field
          ? TEAL + "70"
          : "rgba(255,255,255,0.10)"
    }`,
    boxShadow: focusedField === field ? `0 0 0 3px ${TEAL}18` : "none",
  });

  const inputProps = (field) => ({
    ...register(field),
    onFocus: () => setFocusedField(field),
    onBlur: () => setFocusedField(null),
    className:
      "w-full rounded-[10px] px-3.5 py-2.5 text-[13px] text-white/90 outline-none transition-all duration-200 placeholder:text-white/25 sm:text-[13.5px]",
    style: inputStyle(field),
  });

  return (
    <section
      className="relative min-h-screen w-full overflow-hidden"
      style={{
        background: `linear-gradient(140deg, ${INK} 0%, #060e1f 55%, #040a16 100%)`,
      }}
    >
      <FullScreenLoader isVisible={status === "loading"} />
      <FloatingParticles />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(ellipse 70% 45% at 15% 15%, ${TEAL}09 0%, transparent 55%), radial-gradient(ellipse 55% 40% at 85% 85%, ${BLUE}09 0%, transparent 55%)`,
        }}
      />

 <div className="relative z-10 w-full max-w-[1680px] px-4 sm:px-6 md:px-8 lg:px-12 2xl:px-16 mx-auto pt-24 sm:pt-32 pb-14 sm:pb-20">
        <div ref={headerRef} className="mb-10 text-center sm:mb-14">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={headerInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.45 }}
            className="mb-4 inline-flex items-center gap-2 sm:gap-3"
          >
            <span className="h-px w-5 sm:w-7" style={{ background: TEAL }} />
            <span
              className="text-[9px] font-semibold uppercase tracking-[0.24em] sm:text-[10px] sm:tracking-[0.32em]"
              style={{ color: TEAL }}
            >
              Get in Touch
            </span>
            <span className="h-px w-5 sm:w-7" style={{ background: TEAL }} />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={headerInView ? { opacity: 1, y: 0 } : {}}
            transition={{
              duration: 0.65,
              delay: 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="heading-h2 sm:heading-h1 text-white"
          >
            Let's Start a{" "}
            <span
              style={{
                background: `linear-gradient(90deg, ${TEAL}, ${BLUE})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Conversation
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={headerInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="body-text mx-auto mt-3 max-w-xs sm:max-w-lg text-white/60"
          >
            Whether you're navigating an AI transformation, building a GCC, or
            looking for strategic advisory — let's connect.
          </motion.p>
        </div>

        <div className="grid grid-cols-1  gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-5">
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.25,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="order-2 hidden md:flex h-full flex-col gap-5 lg:order-1"
          >
            <div
              className="relative flex-1 overflow-hidden rounded-2xl"
              style={{
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  background: `radial-gradient(ellipse at 55% 35%, ${TEAL}12 0%, transparent 65%)`,
                }}
              />
              <div className="relative z-10 flex h-full w-full justify-center">
                <SplineRobot />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="order-1 flex h-full flex-col lg:order-2"
          >
            <div
              className="relative flex flex-1 flex-col overflow-hidden rounded-3xl border p-5 sm:p-7 lg:p-9"
              style={{
                background: "rgba(255,255,255,0.025)",
                borderColor: "rgba(255,255,255,0.09)",
                backdropFilter: "blur(24px)",
              }}
            >
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl sm:-right-24 sm:-top-24 sm:h-72 sm:w-72"
                style={{ background: `${TEAL}07` }}
              />
              <div
                className="pointer-events-none absolute -bottom-14 -left-14 h-40 w-40 rounded-full blur-3xl sm:-bottom-20 sm:-left-20 sm:h-56 sm:w-56"
                style={{ background: `${BLUE}07` }}
              />

              <motion.form
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit(onSubmitHandler)}
                className="relative flex flex-col gap-4 sm:gap-5"
              >
                <div className="mb-1">
                  <p
                    className="mb-2 text-[9px] font-semibold uppercase tracking-[0.22em] sm:text-[10px] sm:tracking-[0.28em]"
                    style={{ color: TEAL }}
                  >
                    Send a Message
                  </p>
                  <h2 className="heading-h3 sm:heading-h2 text-white">
                    We'd love to hear from you
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Full Name"
                    required
                    error={errors.name?.message}
                  >
                    <input
                      type="text"
                      placeholder="John Doe"
                      {...inputProps("name")}
                    />
                  </Field>

                  <Field label="Email" required error={errors.email?.message}>
                    <input
                      type="email"
                      placeholder="john@company.com"
                      {...inputProps("email")}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Phone" error={errors.phone?.message}>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      {...inputProps("phone")}
                    />
                  </Field>

                  <Field label="Company" error={errors.company?.message}>
                    <input
                      type="text"
                      placeholder="Acme Corp"
                      {...inputProps("company")}
                    />
                  </Field>
                </div>

                <Field label="Subject" required error={errors.subject?.message}>
                  <input
                    type="text"
                    placeholder="AI Transformation Advisory"
                    {...inputProps("subject")}
                  />
                </Field>

                <Field label="Message" required error={errors.message?.message}>
                  <textarea
                    placeholder="Tell us about your challenge or goal…"
                    rows={5}
                    {...inputProps("message")}
                    className="w-full resize-none rounded-[10px] px-3.5 py-2.5 text-[13px] text-white/90 outline-none transition-all duration-200 placeholder:text-white/25 sm:text-[13.5px]"
                  />
                </Field>

                <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
                  <p className="text-[11.5px] leading-relaxed text-white/55 sm:text-[12.5px]">
                    We collect your name, email address, mobile number and
                    message to respond to your enquiry and provide relevant
                    information about the requested services.
                  </p>

                  <div className="flex flex-col gap-1">
                    <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-white/70 sm:text-[12.5px]">
                      <input
                        type="checkbox"
                        {...register("consent")}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#00C4B4]"
                      />
                      <span>
                        I consent to the processing of my personal data for the
                        purpose of responding to my enquiry.{" "}
                        <span className="text-red-400">*</span>
                      </span>
                    </label>
                    {errors.consent && (
                      <p className="pl-6.5 text-[11px] text-red-400">
                        {errors.consent.message}
                      </p>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-white/70 sm:text-[12.5px]">
                    <input
                      type="checkbox"
                      {...register("newsletter")}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#00C4B4]"
                    />
                    <span>
                      I agree to receive newsletters, promotional communications
                      and company updates.
                    </span>
                  </label>

                  <p className="text-[10.5px] leading-relaxed text-white/40 sm:text-[11.5px]">
                    Refer to our Privacy Notice and Privacy Policy for details
                    on data processing, withdrawal of consent, your rights and
                    grievance redressal.
                  </p>
                </div>

                <motion.button
                  type="submit"
                  disabled={status === "loading"}
                  whileHover={{ scale: status === "loading" ? 1 : 1.015 }}
                  whileTap={{ scale: status === "loading" ? 1 : 0.985 }}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 body-text font-semibold text-white"
                  style={{
                    background: `linear-gradient(90deg, ${TEAL}, ${BLUE})`,
                    opacity: status === "loading" ? 0.75 : 1,
                    cursor: status === "loading" ? "not-allowed" : "pointer",
                    fontFamily: "'Inter', sans-serif",
                    border: "none",
                  }}
                >
                  {status === "loading" ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Sending…
                    </>
                  ) : (
                    <>
                      <Send size={14} strokeWidth={2} /> Send Message
                    </>
                  )}
                </motion.button>
              </motion.form>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {modalConfig.isOpen && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(8px)",
            }}
            onClick={() =>
              setModalConfig((prev) => ({ ...prev, isOpen: false }))
            }
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent="true"
              className="relative w-full max-w-md overflow-hidden rounded-2xl p-6 sm:p-8 text-center shadow-2xl"
              style={{
                background: "linear-gradient(160deg, #0a1329 0%, #050b18 100%)",
                border:
                  modalConfig.type === "success"
                    ? `1.5px solid ${TEAL}60`
                    : "1.5px solid rgba(239, 68, 68, 0.5)",
                boxShadow:
                  modalConfig.type === "success"
                    ? `0 20px 50px -10px ${TEAL}30`
                    : "0 20px 50px -10px rgba(239, 68, 68, 0.3)",
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setModalConfig((prev) => ({ ...prev, isOpen: false }))
                }
                className="absolute top-4 right-4 text-white/50 cursor-pointer hover:text-white transition-colors p-1"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>

              <div
                className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
                style={{
                  background:
                    modalConfig.type === "success"
                      ? `${TEAL}18`
                      : "rgba(239, 68, 68, 0.15)",
                  border:
                    modalConfig.type === "success"
                      ? `1.5px solid ${TEAL}60`
                      : "1.5px solid rgba(239, 68, 68, 0.5)",
                }}
              >
                {modalConfig.type === "success" ? (
                  <CheckCircle2 size={32} style={{ color: TEAL }} />
                ) : (
                  <AlertCircle size={32} className="text-red-400" />
                )}
              </div>

              <h3 className="heading-h3 mb-2 text-white text-center">
                {modalConfig.message}
              </h3>

              <button
                type="button"
                onClick={() =>
                  setModalConfig((prev) => ({ ...prev, isOpen: false }))
                }
                className="w-full rounded-xl py-3 px-6 cursor-pointer body-text font-semibold text-white transition-all hover:opacity-90 active:scale-98"
                style={{
                  background:
                    modalConfig.type === "success"
                      ? `linear-gradient(90deg, ${TEAL}, ${BLUE})`
                      : "linear-gradient(90deg, #ef4444, #dc2626)",
                  boxShadow:
                    modalConfig.type === "success"
                      ? `0 4px 20px ${TEAL}35`
                      : "0 4px 20px rgba(239, 68, 68, 0.35)",
                }}
              >
                {modalConfig.type === "success" ? "Done" : "Try Again"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
