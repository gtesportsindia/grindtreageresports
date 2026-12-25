
document.addEventListener("DOMContentLoaded", function () {

    // POPUPS
    window.openPopup = function(id) {
        document.getElementById(id)?.classList.add("active");
        document.body.style.overflow = "hidden";
    };

    window.closePopup = function(id) {
        document.getElementById(id)?.classList.remove("active");
        document.body.style.overflow = "";
    };

    window.outsideClose = function(event, id) {
        if (event.target.id === id) {
            window.closePopup(id);
        }
    };

    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape") {
            document.querySelectorAll(".popup-overlay.active").forEach(function(popup) {
                popup.classList.remove("active");
            });
            document.body.style.overflow = "";
        }
    });

    // SUPPORT FORM
    window.sendSupport = function(event) {
        event.preventDefault();

        const name = document.getElementById("supportName").value.trim();
        const email = document.getElementById("supportEmail").value.trim();
        const message = document.getElementById("supportMessage").value.trim();

        if (!name || !email || !message) {
            alert("Please fill all fields.");
            return;
        }

        const subject = encodeURIComponent("GT ESPORTS INDIA - Support Request");

        const body = encodeURIComponent(
            "Name: " + name +
            "\nEmail: " + email +
            "\n\nMessage:\n" + message
        );

        window.location.href =
            "mailto:gtesportsindiabuisness@zohomail.in?subject=" + subject + "&body=" + body;
    };

    // GT AI ELEMENTS
    const chatMessages = document.getElementById("chatMessages");
    const chatInput = document.getElementById("chatInput");
    const sendBtn = document.getElementById("sendBtn");
    const typingRow = document.getElementById("typingRow");
    const charCount = document.getElementById("charCount");

    // Stop safely if AI HTML is missing
    if (!chatMessages || !chatInput || !sendBtn || !typingRow || !charCount) {
        console.error("GT AI: Required HTML elements are missing.");
        return;
    }

    let conversation = [];
    let isSending = false;

    // CREATE CHAT MESSAGE
    function addMessage(text, type) {

        const message = document.createElement("div");
        message.className = "message " + (type === "user" ? "user-message" : "ai-message");

        const avatar = document.createElement("div");
        avatar.className = "message-avatar";

        const avatarIcon = document.createElement("i");
        avatarIcon.className = type === "user" ? "ri-user-line" : "ri-robot-2-line";
        avatar.appendChild(avatarIcon);

        const content = document.createElement("div");
        content.className = "message-content";

        const name = document.createElement("div");
        name.className = "message-name";
        name.textContent = type === "user" ? "YOU" : "GT ESPORTS AI AGENT";

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.textContent = text;

        const time = document.createElement("div");
        time.className = "message-time";
        time.textContent = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        content.append(name, bubble, time);
        message.append(avatar, content);
        chatMessages.appendChild(message);

        chatMessages.scrollTo({
            top: chatMessages.scrollHeight,
            behavior: "smooth"
        });
    }

    // TYPING ANIMATION
    function showTyping(show) {
        typingRow.hidden = !show;

        if (show) {
            chatMessages.scrollTo({
                top: chatMessages.scrollHeight,
                behavior: "smooth"
            });
        }
    }

    // INPUT RESIZE AND CHARACTER COUNT
    chatInput.addEventListener("input", function() {
        this.style.height = "auto";
        this.style.height = Math.min(this.scrollHeight, 110) + "px";
        charCount.textContent = this.value.length + " / 2000";
    });

    // SEND AI MESSAGE
    async function sendAIMessage(customMessage) {

        if (isSending) return;

        const message = (customMessage || chatInput.value).trim();

        if (!message) return;

        if (message.length > 2000) {
            addMessage("Please keep your message under 2000 characters.", "ai");
            return;
        }

        isSending = true;
        sendBtn.disabled = true;
        chatInput.disabled = true;

        addMessage(message, "user");

        chatInput.value = "";
        chatInput.style.height = "auto";
        charCount.textContent = "0 / 2000";

        conversation.push({
            role: "user",
            content: message
        });

        showTyping(true);

        try {

            const response = await fetch("/.netlify/functions/gt-ai", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    messages: conversation.slice(-12)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "AI service is unavailable.");
            }

            if (!data.reply) {
                throw new Error("AI returned an empty response.");
            }

            conversation.push({
                role: "assistant",
                content: data.reply
            });

            conversation = conversation.slice(-12);

            showTyping(false);
            addMessage(data.reply, "ai");

        } catch (error) {

            showTyping(false);

            console.error("GT AI error:", error);

            addMessage(
                "Sorry! GT AI is temporarily unavailable. Please try again later or contact gtesportsindiabuisness@zohomail.in.",
                "ai"
            );

        } finally {

            isSending = false;
            sendBtn.disabled = false;
            chatInput.disabled = false;
            chatInput.focus();

        }
    }

    // SEND BUTTON
    sendBtn.addEventListener("click", function() {
        sendAIMessage();
    });

    // ENTER TO SEND
    chatInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendAIMessage();
        }
    });

    // SUGGESTED QUESTIONS
    document.querySelectorAll(".prompt-btn").forEach(function(button) {
        button.addEventListener("click", function() {
            const prompt = this.dataset.prompt;

            if (prompt && !isSending) {
                sendAIMessage(prompt);
            }
        });
    });

});
