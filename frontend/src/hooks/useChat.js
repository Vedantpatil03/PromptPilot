import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";


// ========================================
// CHAT CONFIGURATION
// ========================================

const MAX_MESSAGE_LENGTH = 10000;


// ========================================
// GENERATE UNIQUE MESSAGE ID
// ========================================

function generateMessageId() {

  if (
    typeof globalThis.crypto?.randomUUID ===
    "function"
  ) {

    return globalThis.crypto.randomUUID();

  }

  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;

}


// ========================================
// CREATE STRUCTURED MESSAGE
// ========================================

function createMessage(
  role,
  content,
  status = "completed"
) {

  return {
    id: generateMessageId(),
    role,
    content,
    timestamp: new Date().toISOString(),
    status,
  };

}


// ========================================
// VALIDATE USER PROMPT
// ========================================

function validatePrompt(prompt) {

  if (typeof prompt !== "string") {

    throw new Error(
      "Message must be valid text."
    );

  }

  const cleanPrompt = prompt.trim();

  if (!cleanPrompt) {

    throw new Error(
      "Please enter a message."
    );

  }

  if (
    cleanPrompt.length > MAX_MESSAGE_LENGTH
  ) {

    throw new Error(
      "Message cannot exceed 10,000 characters."
    );

  }

  return cleanPrompt;

}


// ========================================
// VALIDATE AI RESPONSE
// ========================================

function validateResponse(result) {

  if (!result || result.success !== true) {

    throw new Error(
      "The AI service could not generate a response."
    );

  }

  if (
    typeof result.response !== "string" ||
    !result.response.trim()
  ) {

    throw new Error(
      "The AI service returned an empty response."
    );

  }

  return result.response.trim();

}


// ========================================
// CHAT STATE MANAGEMENT HOOK
// ========================================

export function useChat({
  requestResponse,
} = {}) {

  // Conversation messages.

  const [messages, setMessages] = useState([]);


  // Request loading state.

  const [isLoading, setIsLoading] =
    useState(false);


  // Request error state.

  const [error, setError] = useState(null);


  // Failed request information.

  const [failedRequest, setFailedRequest] =
    useState(null);


  // Request lifecycle references.

  const activeRequestRef = useRef(null);

  const mountedRef = useRef(false);


  // ========================================
  // COMPONENT LIFECYCLE CLEANUP
  // ========================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      activeRequestRef.current?.abort();

      activeRequestRef.current = null;

    };

  }, []);


  // ========================================
  // EXECUTE AI RESPONSE REQUEST
  // ========================================

  const executeRequest = useCallback(
    async ({ prompt, userMessageId }) => {

      // Prevent duplicate requests.

      if (
        activeRequestRef.current ||
        !mountedRef.current
      ) {

        return false;

      }


      // Create request cancellation controller.

      const controller = new AbortController();

      activeRequestRef.current = controller;


      // Reset request state.

      setIsLoading(true);

      setError(null);

      setFailedRequest(null);


      // Mark the user message as pending.

      setMessages((previousMessages) =>

        previousMessages.map((message) =>

          message.id === userMessageId
            ? {
                ...message,
                status: "pending",
              }
            : message

        )

      );


      try {

        // Verify that a response service
        // has been provided.

        if (
          typeof requestResponse !== "function"
        ) {

          throw new Error(
            "Chat response service is not connected."
          );

        }


        // Request an AI response.

        const result = await requestResponse(
          {
            prompt,
          },
          {
            signal: controller.signal,
          }
        );


        // Ignore cancelled or outdated requests.

        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          activeRequestRef.current !== controller
        ) {

          return false;

        }


        // Validate the response.

        const responseContent =
          validateResponse(result);


        // Create assistant message.

        const assistantMessage =
          createMessage(
            "assistant",
            responseContent
          );


        // Complete the user message and
        // append the assistant response.

        setMessages((previousMessages) => [

          ...previousMessages.map((message) =>

            message.id === userMessageId
              ? {
                  ...message,
                  status: "completed",
                }
              : message

          ),

          assistantMessage,

        ]);


        setFailedRequest(null);

        return true;

      } catch (requestError) {

        // Ignore cancelled or outdated requests.

        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          activeRequestRef.current !== controller
        ) {

          return false;

        }


        // Store request error.

        setError(
          requestError?.message ||
          "Unable to generate a response. Please try again."
        );


        // Save failed request for retry.

        setFailedRequest({
          prompt,
          userMessageId,
        });


        // Mark user message as failed.

        setMessages((previousMessages) =>

          previousMessages.map((message) =>

            message.id === userMessageId
              ? {
                  ...message,
                  status: "failed",
                }
              : message

          )

        );

        return false;

      } finally {

        // Only update the state belonging
        // to the current request.

        if (
          activeRequestRef.current === controller
        ) {

          activeRequestRef.current = null;

          if (mountedRef.current) {

            setIsLoading(false);

          }

        }

      }

    },
    [requestResponse]
  );


  // ========================================
  // SEND NEW MESSAGE
  // ========================================

  const sendMessage = useCallback(
    async (prompt) => {

      if (
        activeRequestRef.current ||
        !mountedRef.current
      ) {

        return false;

      }


      // Validate the prompt.

      const cleanPrompt =
        validatePrompt(prompt);


      // Create user message.

      const userMessage = createMessage(
        "user",
        cleanPrompt,
        "pending"
      );


      // Append user message immediately.

      setMessages((previousMessages) => [

        ...previousMessages,

        userMessage,

      ]);


      // Execute response request.

      return executeRequest({

        prompt: cleanPrompt,

        userMessageId: userMessage.id,

      });

    },
    [executeRequest]
  );


  // ========================================
  // RETRY FAILED MESSAGE
  // ========================================

  const retryMessage = useCallback(
    async () => {

      if (
        !failedRequest ||
        activeRequestRef.current
      ) {

        return false;

      }


      // Reuse the existing user message ID
      // instead of creating a duplicate.

      return executeRequest(failedRequest);

    },
    [failedRequest, executeRequest]
  );


  // ========================================
  // START NEW CONVERSATION
  // ========================================

  const clearChat = useCallback(() => {

    // Cancel the current request.

    activeRequestRef.current?.abort();

    activeRequestRef.current = null;


    // Reset conversation state.

    setMessages([]);

    setIsLoading(false);

    setError(null);

    setFailedRequest(null);

  }, []);


  // ========================================
  // EXPOSE CHAT STATE AND ACTIONS
  // ========================================

  return {

    messages,

    isLoading,

    error,

    canRetry: Boolean(failedRequest),

    sendMessage,

    retryMessage,

    clearChat,

  };

}