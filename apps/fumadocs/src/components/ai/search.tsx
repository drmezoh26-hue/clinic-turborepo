"use client";
import { type UseChatHelpers, useChat } from "@ai-sdk/react";
import { Presence } from "@radix-ui/react-presence";
import { DefaultChatTransport, type Tool, type UIToolInvocation } from "ai";
import {
  AlertTriangle,
  Loader2,
  MessageCircleIcon,
  RefreshCw,
  SearchIcon,
  Send,
  X,
} from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type SyntheticEvent,
  use,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ChatUIMessage, SearchTool } from "@/app/api/med/route";
import type { PediatricContext, SafetyCheck } from "@/types/search";
import { cn } from "../../lib/cn";
import { Markdown } from "../markdown";
import { buttonVariants } from "../ui/button";

const Context = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
  chat: UseChatHelpers<ChatUIMessage>;
} | null>(null);

export function AISearchPanelHeader({
  className,
  ...props
}: ComponentProps<"div">) {
  const context = useAISearchContext();
  if (!context) return null;
  const { setOpen } = context;

  return (
    <div
      className={cn(
        "sticky top-0 flex items-start gap-2 border rounded-xl bg-fd-secondary text-fd-secondary-foreground shadow-sm",
        className,
      )}
      {...props}
    >
      <div className="px-3 py-2 flex-1">
        <p className="text-sm font-medium mb-2">AI Pediatric Assistant</p>
        <p className="text-xs text-fd-muted-foreground">
          AI provides educational information only. Always consult your
          pediatrician for medical advice.
        </p>
      </div>

      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        className={cn(
          buttonVariants({
            size: "icon-sm",
            color: "ghost",
            className: "text-fd-muted-foreground rounded-full",
          }),
        )}
        onClick={() => setOpen(false)}
      >
        <X />
      </button>
    </div>
  );
}

export function AISearchInputActions() {
  const chatContext = useChatContext();
  if (!chatContext) return null;

  const { messages, status, setMessages, regenerate } = chatContext;
  const isLoading = status === "streaming";

  if (messages.length === 0) return null;

  return (
    <>
      {!isLoading && messages.at(-1)?.role === "assistant" && (
        <button
          type="button"
          className={cn(
            buttonVariants({
              color: "secondary",
              size: "sm",
              className: "rounded-full gap-1.5",
            }),
          )}
          onClick={() => regenerate()}
        >
          <RefreshCw className="size-4" />
          Retry
        </button>
      )}
      <button
        type="button"
        className={cn(
          buttonVariants({
            color: "secondary",
            size: "sm",
            className: "rounded-full",
          }),
        )}
        onClick={() => setMessages([])}
      >
        Clear Chat
      </button>
    </>
  );
}

const StorageKeyInput = "__ai_search_input";
export function AISearchInput(
  props: ComponentProps<"form"> & {
    onEmergencyDetected?: (warning: SafetyCheck) => void;
  },
) {
  const chatContext = useChatContext();
  const [input, setInput] = useState(
    () => localStorage.getItem(StorageKeyInput) ?? "",
  );
  const isLoading =
    chatContext?.status === "streaming" || chatContext?.status === "submitted";

  useEffect(() => {
    if (isLoading) document.getElementById("nd-ai-input")?.focus();
  }, [isLoading]);

  if (!chatContext) return null;

  const { status, sendMessage, stop } = chatContext;

  const onStart = (e?: SyntheticEvent) => {
    e?.preventDefault();
    const message = input.trim();
    if (message.length === 0) return;

    void sendMessage({
      role: "user",
      parts: [
        {
          type: "data-client",
          data: {
            location: location.href,
          } as { location: string; pediatricContext?: PediatricContext },
        },
        {
          type: "text",
          text: message,
        },
      ],
    });
    setInput("");
    localStorage.removeItem(StorageKeyInput);
  };

  return (
    <form
      {...props}
      className={cn("flex items-start pe-2", props.className)}
      onSubmit={onStart}
    >
      <Input
        value={input}
        placeholder={
          isLoading
            ? "AI is answering..."
            : "Ask about symptoms, medications, or child development..."
        }
        autoFocus
        className="p-3"
        disabled={status === "streaming" || status === "submitted"}
        onChange={(e) => {
          setInput(e.target.value);
          localStorage.setItem(StorageKeyInput, e.target.value);
        }}
        onKeyDown={(event) => {
          if (!event.shiftKey && event.key === "Enter") {
            onStart(event);
          }
        }}
      />
      {isLoading ? (
        <button
          key="bn"
          type="button"
          className={cn(
            buttonVariants({
              color: "secondary",
              className: "transition-all rounded-full mt-2 gap-2",
            }),
          )}
          onClick={stop}
        >
          <Loader2 className="size-4 animate-spin text-fd-muted-foreground" />
          Abort Answer
        </button>
      ) : (
        <button
          key="bn"
          type="submit"
          className={cn(
            buttonVariants({
              color: "primary",
              className: "transition-all rounded-full mt-2",
            }),
          )}
          disabled={input.length === 0}
        >
          <Send className="size-4" />
        </button>
      )}
    </form>
  );
}

function List(props: Omit<ComponentProps<"div">, "dir">) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    function callback() {
      const container = containerRef.current;
      if (!container) return;

      container.scrollTo({
        top: container.scrollHeight,
        behavior: "instant",
      });
    }

    const observer = new ResizeObserver(callback);
    callback();

    const element = containerRef.current?.firstElementChild;

    if (element) {
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      {...props}
      className={cn(
        "fd-scroll-container overflow-y-auto min-w-0 flex flex-col",
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}

function Input(props: ComponentProps<"textarea">) {
  const ref = useRef<HTMLDivElement>(null);
  const shared = cn("col-start-1 row-start-1", props.className);

  return (
    <div className="grid flex-1">
      <textarea
        id="nd-ai-input"
        {...props}
        className={cn(
          "resize-none bg-transparent placeholder:text-fd-muted-foreground focus-visible:outline-none",
          shared,
        )}
      />
      <div ref={ref} className={cn(shared, "break-all invisible")}>
        {`${props.value?.toString() ?? ""}\n`}
      </div>
    </div>
  );
}

const roleName: Record<string, string> = {
  user: "Parent/Caregiver",
  assistant: "Pediatric Assistant",
};

function Message({
  message,
  ...props
}: { message: ChatUIMessage } & ComponentProps<"div">) {
  let markdown = "";
  const searchCalls: UIToolInvocation<SearchTool>[] = [];

  for (const part of message.parts ?? []) {
    if (part.type === "text") {
      markdown += part.text;
      continue;
    }

    if (part.type.startsWith("tool-")) {
      const toolName = part.type.slice("tool-".length);
      const p = part as UIToolInvocation<Tool>;

      if (toolName !== "search" || !p.toolCallId) continue;
      searchCalls.push(p);
    }
  }

  return (
    <div {...props}>
      <p
        className={cn(
          "mb-1 text-sm font-medium text-fd-muted-foreground",
          message.role === "assistant" && "text-fd-primary",
        )}
      >
        {roleName[message.role] ?? "unknown"}
      </p>
      <div className="prose text-sm">
        <Markdown text={markdown} />
      </div>

      {searchCalls.map((call) => {
        return (
          <div
            key={call.toolCallId}
            className="flex flex-row gap-2 items-center mt-3 rounded-lg border bg-fd-secondary text-fd-muted-foreground text-xs p-2"
          >
            <SearchIcon className="size-4" />
            {call.state === "output-error" || call.state === "output-denied" ? (
              <p className="text-fd-error">
                {call.errorText ?? "Failed to search"}
              </p>
            ) : (
              <p>
                {!call.output
                  ? "Searching medical database..."
                  : `Found ${call.output.length} relevant resources`}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AISearch({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const chat = useChat<ChatUIMessage>({
    id: "search",
    transport: new DefaultChatTransport({
      api: "/api/chat",
    }),
  });

  return (
    <Context value={useMemo(() => ({ chat, open, setOpen }), [chat, open])}>
      {children}
    </Context>
  );
}

export function AISearchTrigger({
  position = "default",
  className,
  ...props
}: ComponentProps<"button"> & { position?: "default" | "float" }) {
  const context = useAISearchContext();
  if (!context) return null;
  const { open, setOpen } = context;

  const newLocal =
    "fixed bottom-4 gap-3 w-24 inset-e-[calc(--spacing(4)+var(--removed-body-scroll-bar-size,0))] shadow-lg z-20 transition-[translate,opacity]";
  return (
    <button
      type={props.type || "button"}
      data-state={open ? "open" : "closed"}
      className={cn(
        position === "float" && [newLocal, open && "translate-y-10 opacity-0"],
        className,
      )}
      onClick={() => setOpen(!open)}
      {...props}
    >
      {props.children}
    </button>
  );
}

export function AISearchPanel() {
  const context = useAISearchContext();
  if (!context) return null;
  const { open, setOpen } = context;

  return (
    <>
      <HotKeyHandler />
      <style>
        {`
        @keyframes ask-ai-open {
          from {
            translate: 100% 0;
          }
          to {
            translate: 0 0;
          }
        }
        @keyframes ask-ai-close {
          from {
            width: var(--ai-chat-width);
          }
          to {
            width: 0px;
          }
        }`}
      </style>
      <Presence present={open}>
        <div
          className={cn(
            "fixed inset-0 z-30 backdrop-blur-xs bg-fd-overlay lg:hidden",
            open ? "animate-fd-fade-in" : "animate-fd-fade-out",
          )}
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setOpen(false);
            }
          }}
        />
      </Presence>
      <Presence present={open}>
        <div
          className={cn(
            "overflow-hidden z-30 bg-fd-card text-fd-card-foreground [--ai-chat-width:400px] 2xl:[--ai-chat-width:460px]",
            "max-lg:fixed max-lg:inset-x-2 max-lg:inset-y-4 max-lg:border max-lg:rounded-2xl max-lg:shadow-xl",
            "lg:sticky lg:top-0 lg:h-dvh lg:border-s lg:ms-auto lg:in-[#nd-docs-layout]:[grid-area:toc] lg:in-[#nd-notebook-layout]:row-span-full lg:in-[#nd-notebook-layout]:col-start-5",
            open
              ? "animate-fd-dialog-in lg:animate-[ask-ai-open_200ms]"
              : "animate-fd-dialog-out lg:animate-[ask-ai-close_200ms]",
          )}
        >
          <div className="flex flex-col size-full p-2 lg:p-3 lg:w-(--ai-chat-width)">
            <AISearchPanelHeader />
            <AISearchPanelList className="flex-1" />
            <div className="rounded-xl border bg-fd-secondary text-fd-secondary-foreground shadow-sm has-focus-visible:shadow-md">
              <AISearchInput />
              <div className="flex items-center gap-1.5 p-1 empty:hidden">
                <AISearchInputActions />
              </div>
            </div>
          </div>
        </div>
      </Presence>
    </>
  );
}

export function AISearchPanelList({
  className,
  style,
  ...props
}: ComponentProps<"div">) {
  const chatContext = useChatContext();
  if (!chatContext) return null;

  const messages = chatContext.messages.filter((msg) => msg.role !== "system");

  return (
    <List
      className={cn("py-4 overscroll-contain", className)}
      style={{
        maskImage:
          "linear-gradient(to bottom, transparent, white 1rem, white calc(100% - 1rem), transparent 100%)",
        ...style,
      }}
      {...props}
    >
      {messages.length === 0 ? (
        <div className="text-sm text-fd-muted-foreground/80 size-full flex flex-col items-center justify-center text-center gap-2">
          <MessageCircleIcon fill="currentColor" stroke="none" />
          <p>Ask me anything about pediatric care.</p>
          <p className="text-xs">
            I can help with symptoms, medications, vaccines, and development.
          </p>
        </div>
      ) : (
        <div className="flex flex-col px-3 gap-4">
          {chatContext.error && (
            <div className="p-2 bg-fd-secondary text-fd-secondary-foreground border rounded-lg">
              <p className="text-xs text-fd-muted-foreground mb-1">
                Request Failed: {chatContext.error.name}
              </p>
              <p className="text-sm">{chatContext.error.message}</p>
            </div>
          )}
          {messages.map((item) => (
            <Message key={item.id} message={item} />
          ))}
        </div>
      )}
    </List>
  );
}

function HotKeyHandler() {
  useHotKey();
  return null;
}

export function useHotKey() {
  const context = use(Context);
  const open = context?.open ?? false;
  const setOpen = context?.setOpen ?? (() => {});

  const onKeyPress = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      setOpen(false);
      e.preventDefault();
    }

    if (e.key === "/" && (e.metaKey || e.ctrlKey) && !open) {
      setOpen(true);
      e.preventDefault();
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyPress);
    return () => window.removeEventListener("keydown", onKeyPress);
  }, []);
}

export function useAISearchContext() {
  return use(Context);
}

function useChatContext() {
  return use(Context)?.chat;
}

// Pediatric-specific component
export function PediatricAISearchPanel({
  patientContext,
  onEmergencyFlag,
}: {
  patientContext?: PediatricContext;
  onEmergencyFlag?: (warning: SafetyCheck) => void;
}) {
  const [safetyWarnings, setSafetyWarnings] = useState<SafetyCheck[]>([]);

  const chat = useChat<ChatUIMessage>({
    id: "pediatric-search",
    transport: new DefaultChatTransport({
      api: "/api/chat",
      headers: patientContext
        ? {
            "X-Patient-Context": JSON.stringify(patientContext),
          }
        : undefined,
    }),
    onToolCall: async ({ toolCall }) => {
      if (
        toolCall.toolName === "assessUrgency" &&
        "result" in toolCall &&
        toolCall.result
      ) {
        const result = toolCall.result as unknown as SafetyCheck;
        if (result.requiresMedicalAttention) {
          setSafetyWarnings((prev) => [...prev, result]);
          onEmergencyFlag?.(result);
        }
      }
    },
  });

  const [showAgeInput, setShowAgeInput] = useState(!patientContext?.patientAge);

  const handleQuickQuestion = (query: string) => {
    void chat.sendMessage({
      role: "user",
      parts: [
        {
          type: "data-client",
          data: {
            location: location.href,
            pediatricContext: patientContext,
          },
        },
        {
          type: "text",
          text: query,
        },
      ],
    });
  };

  const handleAgeSet = (age: number, unit: "months" | "years") => {
    setShowAgeInput(false);
    void chat.sendMessage({
      role: "user",
      parts: [
        {
          type: "data-client",
          data: {
            location: location.href,
            pediatricContext: {
              ...patientContext,
              patientAge: age,
              patientAgeUnit: unit,
            },
          },
        },
        { type: "text", text: `My child is ${age} ${unit} old.` },
      ],
    });
  };

  return (
    <div className="pediatric-ai-search flex flex-col h-full">
      {safetyWarnings.length > 0 && <SafetyAlert warnings={safetyWarnings} />}

      {showAgeInput && <AgeContextInput onAgeSet={handleAgeSet} />}

      <QuickActionsSection onQuickAction={handleQuickQuestion} />

      <div className="flex-1 overflow-hidden">
        <AISearchPanelList />
      </div>

      <div className="border-t pt-4">
        <AISearchInput />
      </div>
    </div>
  );
}

// Quick actions component for common pediatric queries
function QuickActionsSection({
  onQuickAction,
}: {
  onQuickAction: (action: string) => void;
}) {
  const quickActions = [
    { label: "🤒 Fever", query: "What should I do if my child has a fever?" },
    {
      label: "💊 Medication",
      query: "What are safe medication dosages for children?",
    },
    {
      label: "💉 Vaccines",
      query: "What vaccines does my child need and when?",
    },
    {
      label: "📈 Growth",
      query: "What are the developmental milestones for my child's age?",
    },
    {
      label: "🍼 Feeding",
      query: "What are age-appropriate feeding guidelines?",
    },
    {
      label: "🚨 Emergency",
      query: "When should I take my child to the emergency room?",
    },
    { label: "😴 Sleep", query: "How much sleep does my child need by age?" },
    { label: "🦷 Teething", query: "How can I help my teething baby?" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 p-3 border-b">
      <p className="col-span-2 text-xs text-fd-muted-foreground mb-1">
        Quick Questions:
      </p>
      {quickActions.map((action) => (
        <button
          type="button"
          key={action.label}
          onClick={() => onQuickAction(action.query)}
          className="text-left p-2 text-sm rounded-lg border hover:bg-accent transition-colors"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

// Safety alert component
function SafetyAlert({ warnings }: { warnings: SafetyCheck[] }) {
  const urgentWarnings = warnings.filter(
    (w) => w.urgencyLevel === "emergency" || w.urgencyLevel === "urgent",
  );

  if (urgentWarnings.length === 0) return null;

  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4 mx-3 mt-3 rounded">
      <div className="flex items-start">
        <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
        <div className="ml-3">
          <h3 className="text-sm font-medium text-red-800">
            ⚠️ Requires Immediate Medical Attention
          </h3>
          <div className="mt-2 text-sm text-red-700 space-y-1">
            {urgentWarnings.map((warning, idx) => (
              <p key={warning.recommendation || idx}>
                {warning.recommendation}
              </p>
            ))}
          </div>
          <p className="mt-2 text-xs text-red-600">
            This is not a substitute for professional medical advice. Please
            seek immediate care.
          </p>
        </div>
      </div>
    </div>
  );
}

// Age context input component
function AgeContextInput({
  onAgeSet,
}: {
  onAgeSet: (age: number, unit: "months" | "years") => void;
}) {
  const [age, setAge] = useState("");
  const [unit, setUnit] = useState<"months" | "years">("months");

  const handleSubmit = () => {
    const ageNum = parseInt(age, 10);
    if (!Number.isNaN(ageNum) && ageNum > 0) {
      onAgeSet(ageNum, unit);
    }
  };

  return (
    <div className="bg-blue-50 p-4 rounded-lg mb-4 mx-3 mt-3">
      <p className="text-sm font-medium mb-2">
        👶 For accurate pediatric advice:
      </p>
      <div className="flex gap-2">
        <input
          type="number"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="Child's age"
          className="flex-1 p-2 border rounded"
          min="0"
          max="18"
        />
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value as "months" | "years")}
          className="p-2 border rounded"
        >
          <option value="months">Months (0-24)</option>
          <option value="years">Years (2-18)</option>
        </select>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Set
        </button>
      </div>
      <p className="text-xs text-blue-600 mt-2">
        Providing age helps me give more accurate, age-appropriate information.
      </p>
    </div>
  );
}
