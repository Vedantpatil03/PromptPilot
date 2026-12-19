import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  Bot,
  Plus,
  Info,
  MessageSquare,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// CHAT COMPONENTS
// ========================================

import ChatWindow from "../components/chat/ChatWindow";

import ChatInput from "../components/chat/ChatInput";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Button from "../components/common/Button";

import Modal from "../components/common/Modal";


// ========================================
// CHAT STATE MANAGEMENT
// ========================================

import { useChat } from "../hooks/useChat";


// ========================================
// CHAT RESPONSE SERVICES
// ========================================

import {
  sendDemoMessage,
} from "../services/demoChatService";

import {
  sendMessage as sendLiveMessage,
} from "../services/chatService";

import { CHAT_DEMO_MODE } from "../config/appConfig";

const requestChatResponse = CHAT_DEMO_MODE
  ? sendDemoMessage
  : sendLiveMessage;


// ========================================
// CHAT PAGE
// ========================================

export default function Chat() {

  // ========================================
  // CHAT INPUT STATE
  // ========================================

  const [input, setInput] = useState("");


  // ========================================
  // NEW CHAT CONFIRMATION STATE
  // ========================================

  const [
    showNewChatModal,
    setShowNewChatModal,
  ] = useState(false);


  // ========================================
  // CHAT PAGE LAYOUT
  // ========================================

  const pageRef = useRef(null);


  // ========================================
  // INITIALIZE CHAT HOOK
  // ========================================

  const {

    messages,

    isLoading,

    error,

    canRetry,

    sendMessage,

    retryMessage,

    clearChat,

  } = useChat({

    requestResponse: requestChatResponse,

  });


  // ========================================
  // RESPONSIVE CHAT PAGE HEIGHT
  // ========================================

  useEffect(() => {

    const page = pageRef.current;

    if (!page) {
      return;
    }


    function updatePageHeight() {

      const mainContainer =
        page.closest("main");

      if (!mainContainer) {
        return;
      }


      const mainRect =
        mainContainer.getBoundingClientRect();

      const pageRect =
        page.getBoundingClientRect();


      const wrapper = page.parentElement;

      const bottomPadding = wrapper
        ? parseFloat(
            window.getComputedStyle(wrapper)
              .paddingBottom
          ) || 0
        : 0;


      const availableHeight =
        mainRect.bottom -
        pageRect.top -
        bottomPadding;


      page.style.height =
        `${Math.max(availableHeight, 360)}px`;

    }


    updatePageHeight();

    window.addEventListener(
      "resize",
      updatePageHeight
    );


    let observer;

    const mainContainer =
      page.closest("main");


    if (
      mainContainer &&
      typeof ResizeObserver !== "undefined"
    ) {

      observer = new ResizeObserver(
        updatePageHeight
      );

      observer.observe(mainContainer);

    }


    return () => {

      window.removeEventListener(
        "resize",
        updatePageHeight
      );

      observer?.disconnect();

    };

  }, []);


  // ========================================
  // FOCUS CHAT INPUT
  // ========================================

  const focusChatInput = useCallback(() => {

    document
      .getElementById("chat-message-input")
      ?.focus();

  }, []);


  // ========================================
  // HANDLE SUGGESTED QUESTION
  // ========================================

  function handleSelectPrompt(prompt) {

    if (isLoading) {
      return;
    }

    setInput(prompt);

    focusChatInput();

  }


  // ========================================
  // HANDLE SEND MESSAGE
  // ========================================

  async function handleSendMessage(prompt) {

    const cleanPrompt = prompt.trim();

    if (!cleanPrompt || isLoading) {
      return;
    }


    // Clear the input after accepting
    // the user message.

    setInput("");


    try {

      await sendMessage(cleanPrompt);

    } catch (submissionError) {

      // Restore the input if local
      // validation or submission fails.

      setInput(cleanPrompt);

      throw submissionError;

    }

  }


  // ========================================
  // HANDLE RETRY MESSAGE
  // ========================================

  async function handleRetryMessage() {

    if (!canRetry || isLoading) {
      return;
    }

    await retryMessage();

  }


  // ========================================
  // RESET CHAT CONVERSATION
  // ========================================

  function resetConversation() {

    clearChat();

    setInput("");

    setShowNewChatModal(false);

    toast.success(
      "New conversation started."
    );

  }


  // ========================================
  // HANDLE NEW CHAT BUTTON
  // ========================================

  function handleNewChat() {

    if (
      messages.length > 0 ||
      input.trim() ||
      isLoading
    ) {

      setShowNewChatModal(true);

      return;

    }

    resetConversation();

  }


  // ========================================
  // CHAT PAGE INTERFACE
  // ========================================

  return (
    <section
      ref={pageRef}
      aria-label="PromptPilot AI Chat"
      className="flex min-h-[360px]
                 min-w-0 flex-col
                 overflow-hidden
                 rounded-2xl
                 border border-border
                 bg-background
                 shadow-card
                 animate-fade-in"
    >

      {/* ===================================
          CHAT HEADER
      ==================================== */}

      <header
        className="flex shrink-0
                   items-center
                   justify-between gap-3
                   border-b border-border
                   bg-surface
                   px-3 py-4 sm:px-5"
      >

        <div
          className="flex min-w-0
                     items-center gap-3"
        >

          {/* AI Assistant Logo */}

          <div
            className="flex h-11 w-11
                       shrink-0 items-center
                       justify-center rounded-xl
                       bg-primary-500/10
                       text-primary-500
                       sm:h-12 sm:w-12"
          >

            <Bot
              size={26}
              aria-hidden="true"
            />

          </div>


          {/* AI Assistant Information */}

          <div className="min-w-0">

            <h1
              className="truncate text-base
                         font-semibold
                         text-foreground
                         sm:text-lg"
            >

              PromptPilot AI

            </h1>

            <p
              className="mt-0.5 truncate
                         text-xs text-muted"
            >

              Your intelligent AI assistant

            </p>

          </div>

        </div>


        {/* New Chat Button */}

        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          onClick={handleNewChat}
          className="shrink-0"
          aria-label="Start a new chat"
        >

          New Chat

        </Button>

      </header>


      {/* ===================================
          CHAT MODE INFORMATION
      ==================================== */}

      <div
        className={`flex shrink-0
                   items-start justify-center
                   gap-2 border-b px-3 py-2.5
                   ${CHAT_DEMO_MODE
                     ? "border-amber-500/20 bg-amber-500/5"
                     : "border-primary-500/20 bg-primary-500/5"}`}
      >

        <Info
          size={15}
          aria-hidden="true"
          className={`mt-0.5 shrink-0
                     ${CHAT_DEMO_MODE
                       ? "text-amber-600 dark:text-amber-400"
                       : "text-primary-600 dark:text-primary-400"}`}
        />

        <p
          className={`text-xs leading-relaxed
                     ${CHAT_DEMO_MODE
                       ? "text-amber-700 dark:text-amber-300"
                       : "text-muted"}`}
        >

          {CHAT_DEMO_MODE
            ? "Frontend demonstration mode. Responses are simulated."
            : "Live AI mode. Each request sends only your current message to the backend."}

        </p>

      </div>


      {/* ===================================
          CONVERSATION WINDOW
      ==================================== */}

      <ChatWindow

        messages={messages}

        loading={isLoading}

        error={error}

        onRetry={
          canRetry
            ? handleRetryMessage
            : undefined
        }

        onSelectPrompt={
          handleSelectPrompt
        }

      />


      {/* ===================================
          CHAT INPUT AREA
      ==================================== */}

      <div
        className="shrink-0
                   border-t border-border
                   bg-background
                   px-3 py-3
                   sm:px-5 sm:py-4"
      >

        <ChatInput

          value={input}

          onChange={setInput}

          onSubmit={handleSendMessage}

          loading={isLoading}

        />

      </div>


      {/* ===================================
          NEW CHAT CONFIRMATION MODAL
      ==================================== */}

      <Modal

        open={showNewChatModal}

        onClose={() =>
          setShowNewChatModal(false)
        }

        title="Start a new conversation?"

        size="sm"

        footer={

          <div
            className="flex flex-wrap
                       justify-end gap-2"
          >

            <Button

              variant="secondary"

              onClick={() =>
                setShowNewChatModal(false)
              }

            >

              Cancel

            </Button>


            <Button

              variant="primary"

              icon={Plus}

              onClick={resetConversation}

            >

              New Chat

            </Button>

          </div>

        }

      >

        <div className="space-y-4">

          <div
            className="flex h-12 w-12
                       items-center
                       justify-center
                       rounded-xl
                       bg-primary-500/10
                       text-primary-500"
          >

            <MessageSquare
              size={25}
              aria-hidden="true"
            />

          </div>


          <p
            className="text-sm leading-relaxed
                       text-muted"
          >

            Starting a new conversation
            will clear your current messages
            and any unsent text.

          </p>


          {isLoading && (

            <p
              className="text-xs
                         text-amber-600
                         dark:text-amber-400"
            >

              The browser will stop waiting for
              the current response.

            </p>

          )}

        </div>

      </Modal>

    </section>
  );
}
