
const API = "/api";

const ENDPOINTS = {
    history: "history",
    start: "interview/start",
    answer: "interview/answer",
    resume: "resume/analyze",
    upload: "resume",
    report: "report",
    logout: "logout",
    login: "login",
    register: "register",
    profile: "me",
    coach: "coach",
    analytics: "analytics",
    roadmap: "roadmap"
};

// ============================================
// APPLICATION STATE
// ============================================

let session = null;

let questionStarted = Date.now();

let recognition = null;

let voiceEnabled = true;

let tmToken = sessionStorage.getItem("tm_token") || "";

let tmEmail = sessionStorage.getItem("tm_email") || "";

let tmVoiceUsed = false;

let tmVoiceStart = 0;

let tmVoiceDuration = 0;

let submittingAnswer = false;


// ============================================
// AVAILABLE INTERVIEW ROLES
// ============================================

const roles = [

    "AI/ML Engineer",

    "Generative AI Engineer",

    "Data Scientist",

    "Data Analyst",

    "Python Developer",

    "Frontend Developer",

    "Backend Developer",

    "Full Stack Developer",

    "Software Engineer",

    "DevOps Engineer",

    "Cloud Engineer",

    "Computer Vision Engineer",

    "HR Interview"

];


// ============================================
// UTILITY FUNCTIONS
// ============================================

function $(id) {

    return document.getElementById(id);

}


function value(id) {

    return $(id)?.value || "";

}


function esc(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#39;");

}


function mean(arr, key) {

    if (!arr.length) return 0;

    return Math.round(

        arr.reduce(

            (sum, item) =>

                sum + (Number(item[key]) || 0),

            0

        ) / arr.length

    );

}


function page(name, content) {

    if ($("crumb")) {

        $("crumb").textContent = name;

    }

    if ($("view")) {

        $("view").innerHTML = content;

    }

    document.querySelectorAll("nav button")

        .forEach(button => {

            button.classList.toggle(

                "selected",

                button.dataset.page === name

            );

        });

    window.scrollTo(0, 0);

}


function fail(error) {

    console.error(error);

    const box = document.createElement("div");

    box.className = "error";

    box.textContent =

        error.message || String(error);

    if ($("view")) {

        $("view").prepend(box);

    }

}


function setNavigation(enabled) {

    document.querySelectorAll("nav button")

        .forEach(button => {

            button.disabled = !enabled;

        });

}


// ============================================
// AUTHENTICATION STATE
// ============================================

function clearAuth() {

    tmToken = "";

    tmEmail = "";

    session = null;

    sessionStorage.removeItem("tm_token");

    sessionStorage.removeItem("tm_email");

    if (typeof stopVoice === "function") {

        stopVoice();

    }

    window.speechSynthesis?.cancel();

    setNavigation(false);

}


// ============================================
// API REQUEST HANDLER
// ============================================

async function api(

    path,

    method = "GET",

    data = null

) {

    const options = {

        method,

        credentials: "same-origin",

        headers: {}

    };

    if (tmToken) {

        options.headers.Authorization =

            `Bearer ${tmToken}`;

    }

    if (data instanceof FormData) {

        options.body = data;

    } else if (data !== null) {

        options.headers["Content-Type"] =

            "application/json";

        options.body = JSON.stringify(data);

    }

    const response = await fetch(

        `${API}/${path}`,

        options

    );

    if (!response.ok) {

        let message = await response.text();

        try {

            const parsed = JSON.parse(message);

            message =

                typeof parsed.detail === "string"

                    ? parsed.detail

                    : JSON.stringify(

                        parsed.detail || parsed

                    );

        } catch {

            // Keep original error message.

        }

        if (

            response.status === 401 &&

            !["login", "register"].includes(path)

        ) {

            clearAuth();

            authPage();

        }

        throw new Error(

            message || `Request failed: ${response.status}`

        );

    }

    const type =

        response.headers.get("content-type") || "";

    if (type.includes("application/json")) {

        return response.json();

    }

    return response.text();

}


// ============================================
// LOGIN AND REGISTRATION UI
// ============================================

function authPage(register = false) {

    setNavigation(false);

    page(register ? "Register" : "Login", `

        <div class="hero">

            <small>AI CAREER WORKSPACE</small>

            <h1>Welcome to TalentMind V4</h1>

            <p>

                Your AI-powered interview preparation,

                resume intelligence and career development

                platform.

            </p>

        </div>


        <div class="panel"

             style="max-width:480px;margin:30px auto">

            <h2>

                ${register

                    ? "Create Your Account"

                    : "Welcome Back"}

            </h2>

            <p class="muted">

                ${register

                    ? "Start your AI interview journey."

                    : "Sign in to your private workspace."}

            </p>


            <form onsubmit="event.preventDefault();submitAuth(${register})">

                <label>

                    Email Address

                    <input

                        id="authEmail"

                        type="email"

                        placeholder="Enter your email"

                        autocomplete="email"

                        required>

                </label>


                <label>

                    Password

                    <input

                        id="authPassword"

                        type="password"

                        minlength="8"

                        autocomplete="${register ? "new-password" : "current-password"}"

                        placeholder="Minimum 8 characters"

                        required>

                </label>


                <button

                    id="authButton"

                    type="submit">

                    ${register

                        ? "Create Account"

                        : "Sign In"}

                </button>

            </form>


            <p id="authStatus" role="status"></p>


            <button

                class="ghost"

                onclick="authPage(${!register})">

                ${register

                    ? "Already have an account? Login"

                    : "New user? Create an account"}

            </button>

        </div>

    `);

}


// ============================================
// LOGIN / REGISTER REQUEST
// ============================================

async function submitAuth(register = false) {

    const email = value("authEmail").trim();

    const password = value("authPassword");

    if (!email || password.length < 8) {

        $("authStatus").textContent =

            "Enter a valid email and password.";

        return;

    }

    const button = $("authButton");

    button.disabled = true;

    button.textContent = "Please wait...";

    try {

        const result = await api(

            register

                ? ENDPOINTS.register

                : ENDPOINTS.login,

            "POST",

            {

                email,

                password

            }

        );

        if (!result.token) {

            throw new Error(

                "Authentication token not received."

            );

        }

        tmToken = result.token;

        tmEmail = result.email || email;

        sessionStorage.setItem(

            "tm_token",

            tmToken

        );

        sessionStorage.setItem(

            "tm_email",

            tmEmail

        );

        setNavigation(true);

        await dashboard();

    } catch (error) {

        if ($("authStatus")) {

            $("authStatus").textContent =

                error.message;

        }

    } finally {

        button.disabled = false;

        button.textContent = register

            ? "Create Account"

            : "Sign In";

    }

}


// ============================================
// AUTHENTICATION CHECK
// ============================================

function requireAuth() {

    if (!tmToken) {

        authPage();

        return false;

    }

    return true;

}


// ============================================
// LOGOUT
// ============================================

async function logout() {

    if (!tmToken) {

        authPage();

        return;

    }

    if (!confirm("Do you want to sign out?")) {

        return;

    }

    try {

        await api(

            ENDPOINTS.logout,

            "POST"

        );

        clearAuth();

        authPage();

    } catch (error) {

        if (!tmToken) {

            authPage();

        } else {

            fail(error);

        }

    }

}


// ============================================
// INTERVIEW HISTORY API
// ============================================

async function getHistory() {

    const result = await api(

        ENDPOINTS.history

    );

    if (Array.isArray(result)) {

        return result;

    }

    return result.history ||

        result.sessions ||

        [];

}


// ============================================
// DASHBOARD
// ============================================

async function dashboard() {

    if (!requireAuth()) return;

    page("Overview", `

        <div class="hero">

            <small>AI CAREER WORKSPACE</small>

            <h1>Welcome to TalentMind V4</h1>

            <p>

                Prepare smarter with AI-powered mock interviews,

                resume analysis, semantic evaluation and

                personalized career guidance.

            </p>

            <p class="muted">

                Signed in as ${esc(tmEmail)}

            </p>

            <button onclick="setup()">

                Start AI Interview →

            </button>

        </div>


        <div class="grid">

            <div class="panel">

                <p>Completed Interviews</p>

                <div class="metric" id="total">

                    —

                </div>

            </div>


            <div class="panel">

                <p>Average Performance</p>

                <div class="metric" id="average">

                    —

                </div>

            </div>


            <div class="panel">

                <p>Available Career Roles</p>

                <div class="metric">

                    ${roles.length}

                </div>

            </div>


            <div class="panel">

                <p>Questions Practiced</p>

                <div class="metric" id="questions">

                    —

                </div>

            </div>

        </div>


        <h2>Quick Actions</h2>


        <div class="grid">

            <div class="panel">

                <h2>AI Mock Interview</h2>

                <p>

                    Practice technical, HR,

                    behavioral and company-specific

                    interviews.

                </p>

                <button onclick="setup()">

                    Start Interview

                </button>

            </div>


            <div class="panel">

                <h2>Resume Intelligence</h2>

                <p>

                    Analyze resume compatibility

                    and identify missing skills.

                </p>

                <button onclick="resumePage()">

                    Analyze Resume

                </button>

            </div>


            <div class="panel">

                <h2>Performance Analytics</h2>

                <p>

                    Track answer scores, concept

                    coverage and communication metrics.

                </p>

                <button onclick="analyticsPage()">

                    View Analytics

                </button>

            </div>


            <div class="panel">

                <h2>Learning Roadmap</h2>

                <p>

                    Improve your weak concepts

                    with personalized learning tasks.

                </p>

                <button onclick="roadmapPage()">

                    View Roadmap

                </button>

            </div>


            <div class="panel">

                <h2>Interview History</h2>

                <p>

                    Review previous interviews

                    and download performance reports.

                </p>

                <button onclick="historyPage()">

                    View History

                </button>

            </div>


            <div class="panel">

                <h2>Interview Scheduling</h2>

                <p>

                    Plan your upcoming practice sessions.

                </p>

                <button onclick="schedule()">

                    Schedule Interview

                </button>

            </div>

        </div>


        <div class="panel">

            <h2>Recent Interviews</h2>

            <div id="recent">

                Loading interview history...

            </div>

        </div>

    `);

    try {

        const records = await getHistory();

        if (!$("recent")) return;

        const completed = records.filter(

            item => item.done

        );

        const answers = completed.flatMap(

            item => item.answers || []

        );

        $("total").textContent =

            completed.length;

        $("average").textContent =

            answers.length

                ? mean(answers, "score") + "%"

                : "—";

        $("questions").textContent =

            answers.length;

        $("recent").innerHTML = records.length

            ? records.slice(0, 5).map(item => `

                <div class="entry">

                    <h3>${esc(item.role)}</h3>

                    <p>

                        Company:

                        ${esc(item.company || "General")}

                    </p>

                    <p>

                        ${esc(item.date || "")}

                        ·

                        ${item.done

                            ? "Completed"

                            : "In progress"}

                    </p>

                    <p>

                        Score:

                        ${esc(item.average_score ?? 0)}%

                    </p>

                    <button

                        data-id="${esc(item.id)}"

                        onclick="openHistory(this.dataset.id)">

                        View Interview

                    </button>

                </div>

            `).join("")

            : `

                <p>

                    No interviews yet.

                    Start your first AI interview.

                </p>

            `;

    } catch (error) {

        if ($("recent")) {

            $("recent").textContent =

                "Unable to load history: " +

                error.message;

        }

    }

}


// ============================================
// INTERVIEW CONFIGURATION
// ============================================

function setup() {

    if (!requireAuth()) return;

    page("Live interview", `

        <h1>Configure Your Interview</h1>

        <p>

            Customize your AI interview according

            to your career goals.

        </p>


        <div class="panel">

            <div class="grid">


                <label>

                    Target Role

                    <select id="role">

                        ${roles.map(role => `

                            <option>

                                ${esc(role)}

                            </option>

                        `).join("")}

                    </select>

                </label>


                <label>

                    Target Company

                    <input

                        id="company"

                        placeholder="Google, Amazon, TCS...">

                </label>


                <label>

                    Experience Level

                    <select id="experience">

                        <option>Fresher</option>

                        <option>Internship</option>

                        <option>0-1 years</option>

                        <option>1-3 years</option>

                        <option>3-5 years</option>

                        <option>5+ years</option>

                    </select>

                </label>


                <label>

                    Expected Package (LPA)

                    <input

                        id="package"

                        type="number"

                        min="0.1"

                        max="200"

                        step="0.1"

                        value="6">

                </label>


                <label>

                    Difficulty Level

                    <select id="difficulty">

                        <option value="Auto">

                            Adaptive (Package Based)

                        </option>

                        <option>Beginner</option>

                        <option>Intermediate</option>

                        <option>Advanced</option>

                        <option>Expert</option>

                    </select>

                </label>


                <label>

                    Interview Round

                    <select id="round">

                        <option>Technical</option>

                        <option>HR</option>

                        <option>Behavioral</option>

                        <option>Coding</option>

                        <option>System Design</option>

                        <option>Mixed</option>

                    </select>

                </label>


                <label>

                    Number of Questions

                    <input

                        id="limit"

                        type="number"

                        min="1"

                        max="25"

                        value="10">

                </label>


                <label>

                    AI Voice Assistant

                    <select id="voice">

                        <option value="yes">

                            Enabled

                        </option>

                        <option value="no">

                            Disabled

                        </option>

                    </select>

                </label>

            </div>


            <label>

                Upload Resume (Optional)

                <input

                    type="file"

                    accept=".pdf,application/pdf"

                    onchange="uploadResume(this)">

            </label>


            <p id="resumeStatus" class="muted">

                Upload a text-based PDF resume up to 5 MB.

            </p>


            <label>

                Resume Text

                <textarea

                    id="resume"

                    maxlength="12000"

                    placeholder="Paste your resume here..."></textarea>

            </label>


            <label>

                Job Description

                <textarea

                    id="jd"

                    maxlength="12000"

                    placeholder="Paste your target job description..."></textarea>

            </label>


            <button

                id="launchInterview"

                onclick="startInterview()">

                Launch AI Interview →

            </button>

        </div>

    `);

}


// ============================================
// START INTERVIEW
// ============================================

async function startInterview() {

    if (!requireAuth()) return;

    const limit = Number(value("limit"));

    const salary = Number(value("package"));

    if (

        !Number.isInteger(limit) ||

        limit < 1 ||

        limit > 25

    ) {

        alert(

            "Select between 1 and 25 questions."

        );

        return;

    }

    if (

        !Number.isFinite(salary) ||

        salary < 0.1 ||

        salary > 200

    ) {

        alert(

            "Enter a valid expected package."

        );

        return;

    }

    const button = $("launchInterview");

    button.disabled = true;

    button.textContent = "Preparing interview...";

    voiceEnabled = value("voice") === "yes";

    try {

        const data = {

            role: value("role"),

            company:

                value("company").trim() || "General",

            experience: value("experience"),

            expected_ctc: salary,

            difficulty: value("difficulty"),

            count: limit,

            round: value("round"),

            rounds: value("round") === "Mixed",

            voice: voiceEnabled,

            resume: value("resume").trim(),

            jd: value("jd").trim()

        };

        const result = await api(

            ENDPOINTS.start,

            "POST",

            data

        );

        session = {

            ...result,

            id: result.id || result.session_id,

            role: data.role,

            count: result.question_number || 1,

            limit: result.total_questions || limit

        };

        const question =

            result.question ||

            result.current_question;

        if (!session.id || !question) {

            throw new Error(

                "Backend did not return a valid interview session."

            );

        }

        tmVoiceUsed = false;

        tmVoiceStart = 0;

        tmVoiceDuration = 0;

        submittingAnswer = false;

        questionStarted = Date.now();

        interviewPage(question);

    } catch (error) {

        fail(error);

    } finally {

        button.disabled = false;

        button.textContent =

            "Launch AI Interview →";

    }

}


// ============================================
// END OF PART 1
// PASTE PART 2 BELOW THIS LINE
// ============================================

// ============================================
// TALENTMIND V4
// PART 2 - LIVE INTERVIEW & AI EVALUATION
// ============================================


// ============================================
// AI VOICE ASSISTANT
// ============================================

function speak(text) {

    if (!voiceEnabled || !text) return;

    if (!("speechSynthesis" in window)) {

        console.warn("Speech synthesis unavailable.");

        return;

    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-IN";

    speech.rate = 0.95;

    speech.pitch = 1;

    speech.volume = 1;

    const voices = window.speechSynthesis.getVoices();

    const selectedVoice =

        voices.find(v => v.lang === "en-IN") ||

        voices.find(v => v.lang === "en-US") ||

        voices.find(v => v.lang.startsWith("en"));

    if (selectedVoice) {

        speech.voice = selectedVoice;

    }

    window.speechSynthesis.speak(speech);

}


// ============================================
// TOGGLE VOICE ASSISTANT
// ============================================

function toggleVoice() {

    voiceEnabled = !voiceEnabled;

    if (!voiceEnabled) {

        window.speechSynthesis?.cancel();

    }

    if ($("voiceToggle")) {

        $("voiceToggle").textContent =

            voiceEnabled

                ? "🔊 Voice On"

                : "🔇 Voice Off";

    }

    if (voiceEnabled && session) {

        speak(

            session.question ||

            session.current_question ||

            ""

        );

    }

}


// ============================================
// SPEECH TO TEXT
// ============================================

function startVoice() {

    const SpeechRecognition =

        window.SpeechRecognition ||

        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

        alert(

            "Voice recognition is unavailable. " +

            "Please use Google Chrome or Microsoft Edge."

        );

        return;

    }

    if (recognition) return;

    window.speechSynthesis?.cancel();

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    recognition.continuous = true;

    recognition.interimResults = true;

    recognition.maxAlternatives = 1;

    const originalText = value("answer");

    let finalTranscript = "";

    tmVoiceStart = Date.now();

    recognition.onstart = function () {

        tmVoiceUsed = true;

        if ($("voiceStatus")) {

            $("voiceStatus").textContent =

                "🎙️ Listening... Speak your answer.";

        }

        if ($("micButton")) {

            $("micButton").textContent =

                "⏹ Stop Recording";

        }

    };

    recognition.onresult = function (event) {

        let interimTranscript = "";

        for (

            let i = event.resultIndex;

            i < event.results.length;

            i++

        ) {

            const transcript =

                event.results[i][0].transcript;

            if (event.results[i].isFinal) {

                finalTranscript += transcript + " ";

            } else {

                interimTranscript += transcript;

            }

        }

        if ($("answer")) {

            $("answer").value = [

                originalText,

                finalTranscript,

                interimTranscript

            ].filter(Boolean).join(" ").trim();

        }

        updateAnswerStats();

    };

    recognition.onerror = function (event) {

        if ($("voiceStatus")) {

            $("voiceStatus").textContent =

                "Microphone error: " + event.error;

        }

        console.error(

            "Speech recognition error:",

            event.error

        );

    };

    recognition.onend = function () {

        if (tmVoiceStart) {

            tmVoiceDuration +=

                (Date.now() - tmVoiceStart) / 1000;

            tmVoiceStart = 0;

        }

        recognition = null;

        if ($("micButton")) {

            $("micButton").textContent =

                "🎙️ Start Recording";

        }

        if ($("voiceStatus")) {

            $("voiceStatus").textContent =

                "Recording stopped. Review your answer.";

        }

        updateAnswerStats();

    };

    try {

        recognition.start();

    } catch (error) {

        recognition = null;

        tmVoiceStart = 0;

        fail(error);

    }

}


// ============================================
// STOP VOICE RECORDING
// ============================================

function stopVoice() {

    if (recognition) {

        try {

            recognition.stop();

        } catch (error) {

            console.warn(error);

        }

    }

    if (tmVoiceStart) {

        tmVoiceDuration +=

            (Date.now() - tmVoiceStart) / 1000;

        tmVoiceStart = 0;

    }

}


function toggleRecording() {

    if (recognition) {

        stopVoice();

    } else {

        startVoice();

    }

}


// ============================================
// ANSWER STATISTICS
// ============================================

function updateAnswerStats() {

    const answer = value("answer").trim();

    const words = answer

        ? answer.split(/\s+/).length

        : 0;

    const elapsed = Math.max(

        1,

        Math.round(

            (Date.now() - questionStarted) / 1000

        )

    );

    if ($("wordCount")) {

        $("wordCount").textContent =

            `${words} words`;

    }

    if ($("answerTime")) {

        $("answerTime").textContent =

            `${elapsed}s elapsed`;

    }

}


// ============================================
// LIVE INTERVIEW PAGE
// ============================================

function interviewPage(question = null) {

    if (!requireAuth()) return;

    if (!session) {

        setup();

        return;

    }

    if (session.done || session.completed) {

        resultPage();

        return;

    }

    question =

        question ||

        session.question ||

        session.current_question;

    if (!question) {

        fail(new Error("Interview question unavailable."));

        return;

    }

    session.question = question;

    const total = Number(

        session.total_questions ||

        session.limit ||

        10

    );

    const current = Number(

        session.question_number ||

        (session.answers || []).length + 1

    );

    const answered =

        (session.answers || []).length;

    const progress = Math.min(

        100,

        Math.round(answered / total * 100)

    );

    page("Live interview", `

        <div class="hero">

            <small>LIVE AI INTERVIEW</small>

            <h1>${esc(session.role)}</h1>

            <p>

                ${esc(session.company || "General")}

                ·

                ${esc(session.experience || "Fresher")}

                ·

                ${esc(session.difficulty || "Adaptive")}

            </p>

        </div>


        <div class="grid">

            <div class="panel">

                <p>Current Question</p>

                <div class="metric">

                    ${current}/${total}

                </div>

            </div>


            <div class="panel">

                <p>Interview Round</p>

                <h2>

                    ${esc(

                        session.current_round ||

                        session.round ||

                        "Technical"

                    )}

                </h2>

            </div>


            <div class="panel">

                <p>Expected Package</p>

                <div class="metric">

                    ${esc(session.expected_ctc || "—")} LPA

                </div>

            </div>

        </div>


        <div class="panel">

            <p>Interview Progress — ${progress}%</p>

            <div style="

                height:8px;

                border-radius:20px;

                background:var(--input);

                overflow:hidden;

            ">

                <div style="

                    width:${progress}%;

                    height:100%;

                    background:#6366f1;

                    border-radius:20px;

                "></div>

            </div>

        </div>


        <div class="panel">

            <div style="

                display:flex;

                justify-content:space-between;

                align-items:center;

                gap:10px;

                flex-wrap:wrap;

            ">

                <h2>AI Interviewer</h2>

                <button

                    class="ghost"

                    id="voiceToggle"

                    onclick="toggleVoice()">

                    ${voiceEnabled

                        ? "🔊 Voice On"

                        : "🔇 Voice Off"}

                </button>

            </div>


            <div id="chat"></div>


            <div id="answerArea">

                <label>

                    Your Answer

                    <textarea

                        id="answer"

                        rows="7"

                        maxlength="8000"

                        oninput="updateAnswerStats()"

                        placeholder="Type your answer or use the microphone..."></textarea>

                </label>


                <div style="

                    display:flex;

                    justify-content:space-between;

                    gap:10px;

                    margin:10px 0;

                ">

                    <small id="wordCount">

                        0 words

                    </small>

                    <small id="answerTime">

                        0s elapsed

                    </small>

                </div>


                <p id="voiceStatus" class="muted">

                    You can type or speak your answer.

                </p>


                <div style="

                    display:flex;

                    gap:10px;

                    flex-wrap:wrap;

                ">

                    <button

                        class="ghost"

                        id="micButton"

                        onclick="toggleRecording()">

                        🎙️ Start Recording

                    </button>


                    <button

                        class="ghost"

                        onclick="repeatQuestion()">

                        🔊 Repeat Question

                    </button>


                    <button

                        id="submitAnswerButton"

                        onclick="submitAnswer()">

                        Submit Answer →

                    </button>

                </div>

            </div>


            <div id="feedbackArea"></div>

        </div>


        <div class="panel">

            <h3>Interview Controls</h3>

            <button

                class="ghost"

                onclick="finishInterview()">

                End Interview

            </button>

        </div>

    `);

    // Restore previously answered questions.

    (session.answers || []).forEach(item => {

        addMessage(

            "ai",

            item.question || ""

        );

        addMessage(

            "user",

            item.answer || ""

        );

        addMessage(

            "feedback",

            feedbackHTML(item),

            true

        );

    });

    addMessage(

        "ai",

        question

    );

    questionStarted = Date.now();

    tmVoiceUsed = false;

    tmVoiceDuration = 0;

    tmVoiceStart = 0;

    speak(question);

}


// ============================================
// CHAT MESSAGE RENDERING
// ============================================

function addMessage(type, content, html = false) {

    const chat = $("chat");

    if (!chat) return;

    const message = document.createElement("div");

    const isUser = type === "user";

    const isFeedback = type === "feedback";

    message.className = `message ${type}`;

    message.style.display = "flex";

    message.style.justifyContent =

        isUser ? "flex-end" : "flex-start";

    message.style.margin = "12px 0";
    message.style.width = "100%";
    message.style.maxWidth = "100%";
    message.style.padding = "0";
    message.style.whiteSpace = "normal";
    message.style.background = "transparent";
    message.style.border = "none";

    const bubble = document.createElement("div");

    bubble.style.maxWidth =

        isFeedback ? "100%" : "85%";

    bubble.style.width =

        isFeedback ? "100%" : "auto";

    bubble.style.padding = isFeedback ? "0" : "16px";
    bubble.style.whiteSpace = "normal";

    bubble.style.borderRadius = "14px";

    bubble.style.lineHeight = "1.65";

    bubble.style.overflowWrap = "anywhere";

    bubble.style.background = isUser

        ? "#4f46e5"

        : "var(--input)";

    if (isUser) {

        bubble.style.color = "#ffffff";

    }

    const title = document.createElement("div");

    title.style.fontWeight = "700";

    title.style.marginBottom = "8px";

    title.textContent = isUser

        ? "You"

        : isFeedback

            ? "AI Evaluation"

            : "TalentMind AI";

    if (!isFeedback) bubble.appendChild(title);

    const body = document.createElement("div");

    if (html) {

        body.innerHTML = content;
        body.style.whiteSpace = "normal";

    } else {

        body.textContent = content;

        body.style.whiteSpace = "pre-wrap";

    }

    bubble.appendChild(body);

    message.appendChild(bubble);

    chat.appendChild(message);

}


// ============================================
// REPEAT QUESTION
// ============================================

function repeatQuestion() {

    if (!session) return;

    const question =

        session.question ||

        session.current_question ||

        "";

    if (!question) return;

    voiceEnabled = true;

    if ($("voiceToggle")) {

        $("voiceToggle").textContent =

            "🔊 Voice On";

    }

    speak(question);

}


// ============================================
// SCORE UTILITIES
// ============================================

function normalizeScore(score) {

    const number = Number(score);

    if (!Number.isFinite(number)) {

        return 0;

    }

    return Math.max(

        0,

        Math.min(100, number)

    );

}


function scoreColor(score) {

    if (score >= 80) return "#22c55e";

    if (score >= 60) return "#6366f1";

    if (score >= 40) return "#f59e0b";

    return "#ef4444";

}


function scoreLabel(score) {

    if (score >= 90) return "Excellent";

    if (score >= 75) return "Very Good";

    if (score >= 60) return "Good";

    if (score >= 40) return "Needs Improvement";

    return "More Practice Required";

}


// ============================================
// FEEDBACK HTML
// ============================================

function feedbackHTML(result) {

    if (!result) {

        return "<p>Evaluation unavailable.</p>";

    }

    const score = normalizeScore(result.score);

    const coverage = normalizeScore(

        result.coverage

    );

    const missing = Array.isArray(result.missing)

        ? result.missing

        : [];

    const fillers = Array.isArray(result.fillers)

        ? result.fillers.length

        : Number(result.fillers) || 0;

    return `
        <div class="evaluation-card">
            <div class="evaluation-header"><h3>AI Evaluation</h3><small class="success">Completed</small></div>
            <div class="evaluation-summary">
                <div class="score-circle" style="--score:${score}%;--score-color:${scoreColor(score)};">
                    <span>${Math.round(score)}%</span>
                </div>
                <div class="evaluation-info">
                    <h3 style="color:${scoreColor(score)}">${scoreLabel(score)}</h3>
                    <p>Evaluation method: ${esc(result.method || "Semantic analysis")}</p>
                </div>
            </div>
        <div class="evaluation-grid">

            <div class="evaluation-metric">

                <small>Answer Score</small>

                <h2>${Math.round(score)}%</h2>

            </div>


            <div class="evaluation-metric">

                <small>Concept Coverage</small>

                <h2>${Math.round(coverage)}%</h2>

            </div>


            <div class="evaluation-metric">

                <small>Words Used</small>

                <h2>${esc(result.words ?? "—")}</h2>

            </div>


            <div class="evaluation-metric">

                <small>Response Time</small>

                <h2>

                    ${Number(result.seconds || 0).toFixed(1)}s

                </h2>

            </div>

        </div>


        ${result.voice ? `

            <h3>Communication Analysis</h3>

            <div class="evaluation-grid">

                <div class="evaluation-metric">

                    <small>Speaking Speed</small>

                    <h2>

                        ${esc(result.wpm ?? "—")} WPM

                    </h2>

                </div>

                <div class="evaluation-metric">

                    <small>Filler Words</small>

                    <h2>${fillers}</h2>

                </div>

            </div>

        ` : ""}


        <h3>AI Feedback</h3>

        <p style="white-space:pre-wrap">

            ${esc(

                result.feedback ||

                "Review the reference answer to improve."

            )}

        </p>


        <h3>Missing Concepts</h3>

        ${missing.length ? `

            <div style="

                display:flex;

                gap:8px;

                flex-wrap:wrap;

            ">

                ${missing.map(item => `

                    <span style="

                        background:var(--panel);

                        border:1px solid #f59e0b;

                        padding:6px 10px;

                        border-radius:20px;

                    ">

                        ${esc(item)}

                    </span>

                `).join("")}

            </div>

        ` : `

            <p>No missing concepts identified.</p>

        `}


        <h3 style="margin-top:20px">

            Reference Answer

        </h3>

        <p style="white-space:pre-wrap">

            ${esc(

                result.reference ||

                "Reference answer unavailable."

            )}

        </p>

        </div>
    `;

}


// ============================================
// SUBMIT INTERVIEW ANSWER
// ============================================

async function submitAnswer() {

    if (!session || submittingAnswer) return;

    if (!requireAuth()) return;

    stopVoice();

    const answer = value("answer").trim();

    if (!answer) {

        alert("Please enter or speak your answer.");

        return;

    }

    if (answer.length > 8000) {

        alert("Answer must be under 8000 characters.");

        return;

    }

    submittingAnswer = true;

    const button = $("submitAnswerButton");

    const input = $("answer");

    const elapsed = Math.max(

        1,

        (Date.now() - questionStarted) / 1000

    );

    const seconds = Math.min(

        3600,

        tmVoiceUsed && tmVoiceDuration > 0

            ? tmVoiceDuration

            : elapsed

    );

    const previousQuestion = session.question;

    const previousAnswers =

        (session.answers || []).length;

    if (button) {

        button.disabled = true;

        button.textContent = "AI is evaluating...";

    }

    if (input) {

        input.disabled = true;

    }

    if ($("micButton")) {

        $("micButton").disabled = true;

    }

    try {

        const result = await api(

            ENDPOINTS.answer,

            "POST",

            {

                session_id: session.id,

                answer: answer,

                seconds: seconds,

                voice: tmVoiceUsed

            }

        );

        session = {

            ...session,

            ...result,

            id:

                result.id ||

                result.session_id ||

                session.id

        };

        const feedback =

            result.feedback ||

            (result.answers || []).at(-1);

        addMessage("user", answer);

        if (feedback) {

            addMessage(

                "feedback",

                feedbackHTML(feedback),

                true

            );

        }

        if ($("answerArea")) {

            $("answerArea").style.display = "none";

        }

        const completed = Boolean(

            result.done || result.completed

        );

        const nextQuestion =

            result.next_question ||

            result.question ||

            result.current_question;

        const feedbackIndex =

            (session.answers || []).length - 1;

        if ($("feedbackArea")) {

            $("feedbackArea").innerHTML = `

                <div class="panel">

                    <h3>Answer Evaluated</h3>

                    <p>

                        Review the feedback before continuing.

                    </p>


                    <div style="

                        display:flex;

                        flex-wrap:wrap;

                        gap:10px;

                    ">

                        <button

                            class="ghost"

                            id="coachButton"

                            onclick="getAICoaching(${feedbackIndex})">

                            ✨ Get Detailed AI Coaching

                        </button>


                        <button

                            onclick="${completed

                                ? "resultPage()"

                                : "nextInterviewQuestion()"}">

                            ${completed

                                ? "View Final Results →"

                                : "Next Question →"}

                        </button>

                    </div>


                    <div id="coachResult"></div>

                </div>

            `;

        }

        session.question = nextQuestion || null;

        session.current_question = nextQuestion || null;

        session.last_question = previousQuestion;

        session.last_answer = answer;

        session.done = completed;

        if (

            !completed &&

            !nextQuestion

        ) {

            fail(new Error(

                "Next question was not returned by the backend."

            ));

        }

        if (

            (session.answers || []).length <=

            previousAnswers

        ) {

            console.warn(

                "Answer history was not updated."

            );

        }

        tmVoiceUsed = false;

        tmVoiceDuration = 0;

        tmVoiceStart = 0;

        $("feedbackArea")?.scrollIntoView({

            behavior: "smooth",

            block: "nearest"

        });

    } catch (error) {

        fail(error);

        if (input) {

            input.disabled = false;

        }

    } finally {

        submittingAnswer = false;

        if (button) {

            button.disabled = false;

            button.textContent = "Submit Answer →";

        }

        if ($("micButton")) {

            $("micButton").disabled = false;

        }

    }

}


// ============================================
// NEXT QUESTION
// ============================================

function nextInterviewQuestion() {

    if (!session) return;

    if (session.done || session.completed) {

        resultPage();

        return;

    }

    window.speechSynthesis?.cancel();

    stopVoice();

    const question =

        session.question ||

        session.current_question ||

        session.next_question;

    if (!question) {

        fail(new Error(

            "Unable to load the next question."

        ));

        return;

    }

    interviewPage(question);

}


// ============================================
// OLLAMA AI COACHING
// ============================================

async function getAICoaching(index = -1) {

    if (!session) return;

    const answers = session.answers || [];

    const selected =

        answers[index] ||

        answers.at(-1);

    const question =

        selected?.question ||

        session.last_question;

    const answer =

        selected?.answer ||

        session.last_answer;

    if (!question || !answer) {

        alert("Submit an answer first.");

        return;

    }

    const button = $("coachButton");

    const output = $("coachResult");

    if (button) {

        button.disabled = true;

        button.textContent = "Generating AI coaching...";

    }

    if (output) {

        output.textContent =

            "TalentMind AI is analyzing your response...";

    }

    try {

        const result = await api(

            ENDPOINTS.coach,

            "POST",

            {

                question,

                answer

            }

        );

        if (output) {

            output.innerHTML = `

                <div class="panel" style="margin-top:15px">

                    <h3>Personalized AI Coaching</h3>

                    <div style="

                        white-space:pre-wrap;

                        line-height:1.8;

                        overflow-wrap:anywhere;

                    ">

                        ${esc(

                            result.feedback ||

                            "AI coaching unavailable."

                        )}

                    </div>

                    ${result.available === false ? `

                        <p class="muted">

                            Local Ollama service may be unavailable.

                        </p>

                    ` : ""}

                </div>

            `;

        }

    } catch (error) {

        if (output) {

            output.textContent =

                "AI coaching failed: " +

                error.message;

        }

    } finally {

        if (button) {

            button.disabled = false;

            button.textContent =

                "✨ Get Detailed AI Coaching";

        }

    }

}


// ============================================
// FINISH INTERVIEW
// ============================================

async function finishInterview() {

    if (!session) return;

    if (submittingAnswer) {

        alert("Please wait for answer evaluation.");

        return;

    }

    if (session.done || session.completed) {

        resultPage();

        return;

    }

    if (!confirm(

        "End this interview and generate your performance report?"

    )) {

        return;

    }

    stopVoice();

    window.speechSynthesis?.cancel();

    try {

        const result = await api(

            `finish/${encodeURIComponent(session.id)}`,

            "POST"

        );

        session = {

            ...session,

            ...result,

            done: true,

            completed: true

        };

        resultPage();

    } catch (error) {

        fail(error);

    }

}


// ============================================
// FINAL INTERVIEW RESULTS
// ============================================

function resultPage(record = session) {

    if (!requireAuth()) return;

    if (!record) {

        dashboard();

        return;

    }

    stopVoice();

    window.speechSynthesis?.cancel();

    session = record;

    const answers = record.answers || [];

    const average = answers.length

        ? mean(answers, "score")

        : 0;

    const coverage = answers.length

        ? mean(answers, "coverage")

        : 0;

    const voiceAnswers = answers.filter(

        item => item.voice

    );

    const averageWPM = voiceAnswers.length

        ? mean(voiceAnswers, "wpm")

        : 0;

    const totalFillers = voiceAnswers.reduce(

        (sum, item) => sum + (

            Array.isArray(item.fillers)

                ? item.fillers.length

                : Number(item.fillers) || 0

        ),

        0

    );

    const missing = [...new Set(

        answers.flatMap(item =>

            Array.isArray(item.missing)

                ? item.missing

                : []

        )

    )];

    const roadmap = Array.isArray(record.roadmap)

        ? record.roadmap

        : [];

    const total =

        record.total_questions ||

        record.limit ||

        answers.length;

    page("Interview Results", `

        <div class="hero">

            <small>INTERVIEW PERFORMANCE REPORT</small>

            <h1>Interview Results</h1>

            <p>

                ${esc(record.role)}

                ·

                ${esc(record.company || "General")}

            </p>

        </div>


        <div class="panel"

             style="text-align:center;padding:30px">

            <div style="

                width:150px;

                height:150px;

                border-radius:50%;

                border:8px solid ${scoreColor(average)};

                display:grid;

                place-items:center;

                margin:20px auto;

                font-size:38px;

                font-weight:800;

                color:${scoreColor(average)};

            ">

                ${average}%

            </div>


            <h2>${scoreLabel(average)}</h2>

            <p>

                Overall Interview Performance

            </p>

        </div>


        <div class="grid">

            <div class="panel">

                <p>Questions Answered</p>

                <div class="metric">

                    ${answers.length}/${total}

                </div>

            </div>


            <div class="panel">

                <p>Concept Coverage</p>

                <div class="metric">

                    ${coverage}%

                </div>

            </div>


            <div class="panel">

                <p>Average Speaking Speed</p>

                <div class="metric">

                    ${voiceAnswers.length

                        ? averageWPM + " WPM"

                        : "N/A"}

                </div>

            </div>


            <div class="panel">

                <p>Filler Words</p>

                <div class="metric">

                    ${voiceAnswers.length

                        ? totalFillers

                        : "N/A"}

                </div>

            </div>

        </div>


        <div class="panel">

            <h2>Question-wise Performance</h2>

            ${answers.length ? answers.map(

                (item, index) => `

                    <div style="margin:20px 0">

                        <p>

                            Q${index + 1}.

                            ${esc(item.question)}

                        </p>

                        <div style="

                            display:flex;

                            gap:12px;

                            align-items:center;

                        ">

                            <div style="

                                flex:1;

                                height:10px;

                                background:var(--input);

                                border-radius:20px;

                                overflow:hidden;

                            ">

                                <div style="

                                    width:${normalizeScore(item.score)}%;

                                    height:100%;

                                    background:${scoreColor(item.score)};

                                    border-radius:20px;

                                "></div>

                            </div>

                            <strong>

                                ${Math.round(normalizeScore(item.score))}%

                            </strong>

                        </div>

                    </div>

                `

            ).join("") : `

                <p>No answers submitted.</p>

            `}

        </div>


        <div class="panel">

            <h2>Skills to Improve</h2>

            ${missing.length ? `

                <div style="

                    display:flex;

                    flex-wrap:wrap;

                    gap:10px;

                ">

                    ${missing.map(item => `

                        <span style="

                            padding:8px 14px;

                            border-radius:20px;

                            border:1px solid #f59e0b;

                        ">

                            ${esc(item)}

                        </span>

                    `).join("")}

                </div>

            ` : `

                <p>

                    ${answers.length

                        ? "No missing concepts identified."

                        : "Complete an interview to identify skill gaps."}

                </p>

            `}

        </div>


        <div class="panel">

            <h2>Personalized Learning Roadmap</h2>

            ${roadmap.length ? roadmap.map(task => `

                <div class="entry">

                    <h3>

                        Day ${esc(task.day)}

                        —

                        ${esc(task.topic)}

                    </h3>

                    <p>${esc(task.task)}</p>

                </div>

            `).join("") : `

                <p>No learning tasks generated yet.</p>

            `}

        </div>


        <div class="panel">

            <h2>Detailed Answer Review</h2>

            ${answers.map((item, index) => `

                <details style="margin:15px 0">

                    <summary style="

                        cursor:pointer;

                        padding:12px;

                        font-weight:600;

                    ">

                        Q${index + 1}.

                        ${esc(item.question)}

                        —

                        ${Math.round(normalizeScore(item.score))}%

                    </summary>

                    <div style="padding:15px">

                        <h3>Your Answer</h3>

                        <p style="white-space:pre-wrap">

                            ${esc(item.answer)}

                        </p>

                        ${feedbackHTML(item)}

                    </div>

                </details>

            `).join("")}

        </div>


        <div class="panel">

            <div style="

                display:flex;

                flex-wrap:wrap;

                gap:12px;

            ">

                <button

                    data-id="${esc(record.id || record.session_id)}"

                    onclick="downloadReport(this.dataset.id)">

                    📄 Download PDF Report

                </button>


                <button

                    class="ghost"

                    onclick="setup()">

                    Start New Interview

                </button>


                <button

                    class="ghost"

                    onclick="dashboard()">

                    Back to Dashboard

                </button>

            </div>

        </div>

    `);

}


// ============================================
// DOWNLOAD PDF REPORT
// ============================================

async function downloadReport(id = null) {

    if (!requireAuth()) return;

    const sessionId =

        id ||

        session?.id ||

        session?.session_id;

    if (!sessionId) {

        alert("Interview session unavailable.");

        return;

    }

    try {

        const response = await fetch(

            `${API}/${ENDPOINTS.report}/${encodeURIComponent(sessionId)}`,

            {

                method: "GET",

                headers: {

                    Authorization: `Bearer ${tmToken}`

                }

            }

        );

        if (response.status === 401) {

            clearAuth();

            authPage();

            return;

        }

        if (!response.ok) {

            throw new Error(

                "Report generation failed: " +

                response.status

            );

        }

        const blob = await response.blob();

        if (

            !blob.type.includes("pdf") &&

            !blob.type.includes("octet-stream")

        ) {

            throw new Error(

                "Server did not return a PDF file."

            );

        }

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =

            `TalentMind-Report-${sessionId}.pdf`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

    } catch (error) {

        fail(error);

    }

}


// ============================================
// END OF PART 2
// PASTE PART 3 BELOW THIS LINE
// ============================================

// ============================================
// TALENTMIND V4
// PART 3 - CAREER TOOLS & INITIALIZATION
// ============================================


// ============================================
// RESUME PDF UPLOAD
// ============================================

async function uploadResume(input) {

    if (!requireAuth()) return;

    const file = input.files?.[0];

    if (!file) return;

    const status = $("resumeStatus");

    if (!file.name.toLowerCase().endsWith(".pdf")) {

        alert("Please upload a PDF file.");

        input.value = "";

        return;

    }

    if (file.size > 5 * 1024 * 1024) {

        alert("Maximum file size is 5 MB.");

        input.value = "";

        return;

    }

    const formData = new FormData();

    formData.append("file", file);

    input.disabled = true;

    if (status) {

        status.textContent = "Extracting resume text...";

    }

    try {

        const result = await api(

            ENDPOINTS.upload,

            "POST",

            formData

        );

        if (!result.text?.trim()) {

            throw new Error(

                "No readable text found in this PDF."

            );

        }

        if ($("resume")) {

            $("resume").value = result.text.slice(0, 12000);

        }

        if (status) {

            status.textContent =

                "Resume uploaded successfully: " + file.name;

        }

    } catch (error) {

        if (status) {

            status.textContent =

                "Upload failed: " + error.message;

        }

    } finally {

        input.disabled = false;

    }

}


// ============================================
// RESUME INTELLIGENCE PAGE
// ============================================

function resumePage() {

    if (!requireAuth()) return;

    page("Resume analyzer", `

        <div class="hero">

            <small>AI RESUME INTELLIGENCE</small>

            <h1>Resume & ATS Analyzer</h1>

            <p>

                Analyze your resume against a job description,

                identify missing skills and improve your

                job application readiness.

            </p>

        </div>


        <div class="panel">

            <h2>Upload Your Resume</h2>

            <label>

                Resume PDF

                <input

                    type="file"

                    accept=".pdf,application/pdf"

                    onchange="uploadResume(this)">

            </label>


            <p id="resumeStatus" class="muted">

                Supported format: PDF · Maximum 5 MB

            </p>


            <label>

                Resume Text

                <textarea

                    id="resume"

                    rows="12"

                    maxlength="12000"

                    placeholder="Upload your resume or paste its text here..."></textarea>

            </label>


            <label>

                Target Job Description

                <textarea

                    id="jd"

                    rows="10"

                    maxlength="12000"

                    placeholder="Paste the job description here..."></textarea>

            </label>


            <button

                id="analyzeButton"

                onclick="analyzeResume()">

                Analyze Resume →

            </button>

        </div>


        <div id="resumeResult"></div>

    `);

}


// ============================================
// ATS AND SKILL GAP ANALYSIS
// ============================================

async function analyzeResume() {

    if (!requireAuth()) return;

    const resume = value("resume").trim();

    const jd = value("jd").trim();

    if (!resume) {

        alert("Upload or paste your resume first.");

        return;

    }

    if (!jd) {

        alert("Enter the target job description.");

        return;

    }

    const button = $("analyzeButton");

    const output = $("resumeResult");

    button.disabled = true;

    button.textContent = "Analyzing resume...";

    output.textContent =

        "AI is comparing your resume with the job requirements...";

    try {

        const result = await api(

            ENDPOINTS.resume,

            "POST",

            {

                resume,

                jd

            }

        );

        if (!$("resumeResult")) return;

        const score = normalizeScore(

            result.ats_score ??

            result.score ??

            result.match_score ??

            0

        );

        const matched =

            result.matched_skills ||

            result.matched ||

            [];

        const missing =

            result.missing_skills ||

            result.missing ||

            [];

        const suggestions =

            result.suggestions ||

            result.recommendations ||

            [];

        output.innerHTML = `

            <div class="panel"

                 style="text-align:center;padding:30px">

                <h2>Estimated ATS Compatibility</h2>

                <div style="

                    width:150px;

                    height:150px;

                    border:8px solid ${scoreColor(score)};

                    border-radius:50%;

                    display:grid;

                    place-items:center;

                    margin:20px auto;

                    font-size:38px;

                    font-weight:800;

                    color:${scoreColor(score)};

                ">

                    ${Math.round(score)}%

                </div>

                <h3>${scoreLabel(score)}</h3>

                <p class="muted">

                    Estimated skill compatibility, not an

                    official employer ATS result.

                </p>

            </div>


            <div class="grid">

                <div class="panel">

                    <h3>Matched Skills</h3>

                    <div class="metric"

                         style="color:#22c55e">

                        ${Array.isArray(matched)

                            ? matched.length

                            : 0}

                    </div>

                </div>


                <div class="panel">

                    <h3>Missing Skills</h3>

                    <div class="metric"

                         style="color:#f59e0b">

                        ${Array.isArray(missing)

                            ? missing.length

                            : 0}

                    </div>

                </div>

            </div>


            <div class="panel">

                <h2>Matched Skills</h2>

                ${skillTags(matched, "#22c55e")}

            </div>


            <div class="panel">

                <h2>Skill Gap Analysis</h2>

                ${skillTags(missing, "#f59e0b")}

            </div>


            <div class="panel">

                <h2>Resume Improvement Recommendations</h2>

                ${Array.isArray(suggestions) && suggestions.length

                    ? suggestions.map(item => `

                        <p>• ${esc(item)}</p>

                    `).join("")

                    : `

                        <p>

                            Add relevant skills only when you

                            genuinely possess them.

                        </p>

                        <p>

                            Include measurable project outcomes

                            and relevant technical experience.

                        </p>

                        <p>

                            Use clear headings and tailor your

                            resume to the target role.

                        </p>

                    `}

            </div>

        `;

        output.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    } catch (error) {

        output.textContent =

            "Resume analysis failed: " + error.message;

    } finally {

        button.disabled = false;

        button.textContent = "Analyze Resume →";

    }

}


// ============================================
// SKILL TAG COMPONENT
// ============================================

function skillTags(items, color = "#6366f1") {

    if (!Array.isArray(items) || !items.length) {

        return "<p>No skills identified.</p>";

    }

    return `

        <div style="

            display:flex;

            gap:10px;

            flex-wrap:wrap;

            margin:15px 0;

        ">

            ${items.map(item => `

                <span style="

                    padding:8px 14px;

                    border:1px solid ${color};

                    border-radius:20px;

                    background:var(--input);

                ">

                    ${esc(item)}

                </span>

            `).join("")}

        </div>

    `;

}


// ============================================
// ADVANCED PERFORMANCE ANALYTICS
// ============================================

async function analyticsPage() {

    if (!requireAuth()) return;

    page("Analytics", `

        <div class="hero">

            <small>AI PERFORMANCE INTELLIGENCE</small>

            <h1>Performance Analytics</h1>

            <p>

                Track your interview performance,

                communication skills and learning progress.

            </p>

        </div>


        <div id="analyticsContent">

            <div class="panel">

                Loading analytics...

            </div>

        </div>

    `);

    try {

        const [stats, history] = await Promise.all([

            api(ENDPOINTS.analytics),

            getHistory()

        ]);

        const output = $("analyticsContent");

        if (!output) return;

        const completed = history.filter(

            item => item.done || item.completed

        );

        const answers = completed.flatMap(

            item => item.answers || []

        );

        const average = normalizeScore(

            stats.average_score ??

            mean(answers, "score")

        );

        const coverage = normalizeScore(

            stats.average_coverage ??

            mean(answers, "coverage")

        );

        const voiceAnswers = answers.filter(

            item => item.voice

        );

        const roleStats = {};

        completed.forEach(item => {

            const role = item.role || "General";

            if (!roleStats[role]) {

                roleStats[role] = [];

            }

            roleStats[role].push(

                ...(item.answers || [])

            );

        });

        const missingCounts = {};

        answers.forEach(item => {

            if (Array.isArray(item.missing)) {

                item.missing.forEach(skill => {

                    missingCounts[skill] =

                        (missingCounts[skill] || 0) + 1;

                });

            }

        });

        const weakSkills = Object.entries(missingCounts)

            .sort((a, b) => b[1] - a[1])

            .slice(0, 10);

        const recent = [...completed]

            .sort((a, b) =>

                String(a.date || "").localeCompare(

                    String(b.date || "")

                )

            )

            .slice(-10);

        output.innerHTML = `

            <div class="grid">

                ${metricCard(

                    "Total Interviews",

                    stats.total_interviews ?? history.length

                )}

                ${metricCard(

                    "Completed Interviews",

                    stats.completed_interviews ?? completed.length

                )}

                ${metricCard(

                    "Questions Practiced",

                    stats.questions_practiced ?? answers.length

                )}

                ${metricCard(

                    "Average Score",

                    Math.round(average) + "%"

                )}

                ${metricCard(

                    "Concept Coverage",

                    Math.round(coverage) + "%"

                )}

                ${metricCard(

                    "Average Speaking Speed",

                    stats.average_wpm != null

                        ? Math.round(stats.average_wpm) + " WPM"

                        : voiceAnswers.length

                            ? mean(voiceAnswers, "wpm") + " WPM"

                            : "N/A"

                )}

                ${metricCard(

                    "Total Filler Words",

                    stats.total_fillers ?? 0

                )}

                ${metricCard(

                    "Average Response Time",

                    Number(stats.average_duration || 0)

                        .toFixed(1) + "s"

                )}

            </div>


            <div class="panel">

                <h2>Performance Overview</h2>

                ${performanceBar(

                    "Overall Answer Score",

                    average

                )}

                ${performanceBar(

                    "Concept Coverage",

                    coverage

                )}

            </div>


            <div class="panel">

                <h2>Interview Performance Trend</h2>

                ${recent.length

                    ? trendChart(recent)

                    : "<p>Complete an interview to see your progress.</p>"}

            </div>


            <div class="panel">

                <h2>Role-wise Performance</h2>

                ${Object.keys(roleStats).length

                    ? Object.entries(roleStats)

                        .map(([role, items]) =>

                            performanceBar(

                                role,

                                mean(items, "score")

                            )

                        ).join("")

                    : "<p>No completed interviews available.</p>"}

            </div>


            <div class="panel">

                <h2>Frequently Missed Concepts</h2>

                ${weakSkills.length

                    ? weakSkills.map(([skill, count]) => `

                        <div class="entry">

                            <strong>${esc(skill)}</strong>

                            <p class="muted">

                                Missed in ${count}

                                evaluated answer(s).

                            </p>

                        </div>

                    `).join("")

                    : "<p>No missing concepts recorded.</p>"}

            </div>


            <div class="panel">

                <h2>Recommended Next Step</h2>

                <p>

                    Review your weak concepts and practice

                    another interview to track improvement.

                </p>

                <button onclick="roadmapPage()">

                    Open Learning Roadmap →

                </button>

            </div>

        `;

    } catch (error) {

        if ($("analyticsContent")) {

            $("analyticsContent").textContent =

                "Unable to load analytics: " + error.message;

        }

    }

}


// ============================================
// ANALYTICS COMPONENTS
// ============================================

function metricCard(label, number) {

    return `

        <div class="panel">

            <p class="muted">${esc(label)}</p>

            <div class="metric">

                ${esc(number)}

            </div>

        </div>

    `;

}


function performanceBar(label, score) {

    const safeScore = normalizeScore(score);

    return `

        <div style="margin:20px 0">

            <div style="

                display:flex;

                justify-content:space-between;

                gap:12px;

                margin-bottom:10px;

            ">

                <strong>${esc(label)}</strong>

                <strong>${Math.round(safeScore)}%</strong>

            </div>


            <div style="

                height:12px;

                background:var(--input);

                border-radius:20px;

                overflow:hidden;

            ">

                <div style="

                    width:${safeScore}%;

                    height:100%;

                    background:${scoreColor(safeScore)};

                    border-radius:20px;

                "></div>

            </div>

        </div>

    `;

}


// ============================================
// INTERVIEW TREND CHART
// ============================================

function trendChart(records) {

    return `

        <div style="

            display:flex;

            align-items:flex-end;

            gap:14px;

            min-height:240px;

            overflow-x:auto;

            padding:20px 5px;

        ">

            ${records.map((item, index) => {

                const score = normalizeScore(

                    item.average_score ??

                    mean(item.answers || [], "score")

                );

                return `

                    <div style="

                        flex:1;

                        min-width:48px;

                        text-align:center;

                    ">

                        <strong>

                            ${Math.round(score)}%

                        </strong>


                        <div style="

                            height:180px;

                            display:flex;

                            align-items:flex-end;

                            margin-top:8px;

                        ">

                            <div style="

                                height:${score}%;

                                width:100%;

                                background:${scoreColor(score)};

                                border-radius:8px 8px 0 0;

                            "></div>

                        </div>


                        <small>

                            Session ${index + 1}

                        </small>

                    </div>

                `;

            }).join("")}

        </div>

    `;

}


// ============================================
// PERSONALIZED LEARNING ROADMAP
// ============================================

async function roadmapPage() {

    if (!requireAuth()) return;

    page("Roadmap", `

        <div class="hero">

            <small>PERSONALIZED AI LEARNING</small>

            <h1>Your Learning Roadmap</h1>

            <p>

                Improve your weak concepts with

                interview-based learning recommendations.

            </p>

        </div>


        <div id="roadmapContent">

            <div class="panel">

                Loading learning roadmap...

            </div>

        </div>

    `);

    try {

        const result = await api(

            ENDPOINTS.roadmap

        );

        const output = $("roadmapContent");

        if (!output) return;

        const roadmaps = Array.isArray(result)

            ? result

            : result.roadmaps || [];

        if (!roadmaps.length) {

            output.innerHTML = `

                <div class="panel">

                    <h2>No Roadmap Yet</h2>

                    <p>

                        Complete an AI interview to receive

                        personalized learning tasks.

                    </p>

                    <button onclick="setup()">

                        Start Interview

                    </button>

                </div>

            `;

            return;

        }

        output.innerHTML = roadmaps.map(

            (record, index) => {

                const tasks = record.tasks || [];

                const sessionId =

                    record.session_id ||

                    `roadmap-${index}`;

                return `

                    <div class="panel">

                        <h2>${esc(record.role || "Learning Plan")}</h2>

                        <p class="muted">

                            ${esc(record.date || "")}

                        </p>

                        <p>

                            ${tasks.length} learning tasks

                        </p>


                        ${tasks.map((task, taskIndex) => {

                            const taskId =

                                `${sessionId}-${taskIndex}`;

                            return `

                                <div class="entry"

                                     style="padding:15px 0">

                                    <label style="

                                        display:flex;

                                        gap:12px;

                                        align-items:flex-start;

                                    ">

                                        <input

                                            type="checkbox"

                                            style="width:auto"

                                            data-task="${esc(taskId)}"

                                            ${isTaskDone(taskId)

                                                ? "checked"

                                                : ""}

                                            onchange="toggleTask(this.dataset.task,this.checked)">


                                        <span>

                                            <strong>

                                                Day ${esc(task.day)}

                                                —

                                                ${esc(task.topic)}

                                            </strong>


                                            <p>

                                                ${esc(task.task)}

                                            </p>

                                        </span>

                                    </label>

                                </div>

                            `;

                        }).join("")}

                    </div>

                `;

            }

        ).join("");

    } catch (error) {

        if ($("roadmapContent")) {

            $("roadmapContent").textContent =

                "Unable to load roadmap: " + error.message;

        }

    }

}


// ============================================
// ROADMAP TASK PROGRESS
// ============================================

function roadmapKey() {

    return "tm_roadmap_" +

        tmEmail.toLowerCase();

}


function getCompletedTasks() {

    try {

        return JSON.parse(

            localStorage.getItem(roadmapKey()) || "{}"

        ) || {};

    } catch {

        return {};

    }

}


function isTaskDone(id) {

    return Boolean(

        getCompletedTasks()[id]

    );

}


function toggleTask(id, checked) {

    const tasks = getCompletedTasks();

    tasks[id] = checked;

    localStorage.setItem(

        roadmapKey(),

        JSON.stringify(tasks)

    );

}


// ============================================
// INTERVIEW HISTORY
// ============================================

async function historyPage() {

    if (!requireAuth()) return;

    page("History", `

        <div class="hero">

            <small>YOUR INTERVIEW JOURNEY</small>

            <h1>Interview History</h1>

            <p>

                Review your previous interviews,

                resume incomplete sessions and

                download performance reports.

            </p>

        </div>


        <div class="panel">

            <label>

                Search Interviews

                <input

                    id="historySearch"

                    placeholder="Search role or company..."

                    oninput="filterHistory()">

            </label>


            <label>

                Interview Status

                <select

                    id="historyFilter"

                    onchange="filterHistory()">

                    <option value="all">

                        All Interviews

                    </option>

                    <option value="completed">

                        Completed

                    </option>

                    <option value="pending">

                        In Progress

                    </option>

                </select>

            </label>

        </div>


        <div id="historyContent">

            <div class="panel">

                Loading interview history...

            </div>

        </div>

    `);

    try {

        historyRecords = await getHistory();

        if ($("historyContent")) {

            filterHistory();

        }

    } catch (error) {

        if ($("historyContent")) {

            $("historyContent").textContent =

                "Unable to load history: " + error.message;

        }

    }

}


let historyRecords = [];


// ============================================
// SEARCH AND FILTER HISTORY
// ============================================

function filterHistory() {

    const search = value("historySearch")

        .trim()

        .toLowerCase();

    const status = value("historyFilter") || "all";

    const records = historyRecords.filter(item => {

        const text = [

            item.role,

            item.company,

            item.difficulty,

            item.date

        ].join(" ").toLowerCase();

        const done = Boolean(

            item.done || item.completed

        );

        const matchesStatus =

            status === "all" ||

            (status === "completed" && done) ||

            (status === "pending" && !done);

        return text.includes(search) && matchesStatus;

    });

    const output = $("historyContent");

    if (!output) return;

    if (!records.length) {

        output.innerHTML = `

            <div class="panel">

                <h2>No Interviews Found</h2>

                <p>

                    Start a new interview or change your filters.

                </p>

                <button onclick="setup()">

                    Start Interview

                </button>

            </div>

        `;

        return;

    }

    output.innerHTML = records.map(item => {

        const done = Boolean(

            item.done || item.completed

        );

        const id = item.id || item.session_id;

        const score = normalizeScore(

            item.average_score ??

            mean(item.answers || [], "score")

        );

        return `

            <div class="panel">

                <div style="

                    display:flex;

                    justify-content:space-between;

                    gap:15px;

                    flex-wrap:wrap;

                ">

                    <div>

                        <h2>${esc(item.role)}</h2>

                        <p>

                            ${esc(item.company || "General")}

                            ·

                            ${esc(item.difficulty || "Auto")}

                        </p>

                        <p class="muted">

                            ${esc(item.date || "")}

                        </p>

                    </div>


                    <div>

                        <strong style="

                            color:${done

                                ? "#22c55e"

                                : "#f59e0b"};

                        ">

                            ${done

                                ? "Completed"

                                : "In Progress"}

                        </strong>


                        <h2>${Math.round(score)}%</h2>

                    </div>

                </div>


                <p>

                    Questions answered:

                    ${(item.answers || []).length}

                    /

                    ${esc(item.total_questions || "—")}

                </p>


                <div style="

                    display:flex;

                    gap:10px;

                    flex-wrap:wrap;

                ">

                    <button

                        data-id="${esc(id)}"

                        onclick="openHistory(this.dataset.id)">

                        ${done

                            ? "View Results"

                            : "Resume Interview"}

                    </button>


                    ${done ? `

                        <button

                            class="ghost"

                            data-id="${esc(id)}"

                            onclick="downloadReport(this.dataset.id)">

                            Download PDF

                        </button>

                    ` : ""}

                </div>

            </div>

        `;

    }).join("");

}


// ============================================
// OPEN PREVIOUS INTERVIEW
// ============================================

async function openHistory(id) {

    if (!requireAuth()) return;

    try {

        const records = await getHistory();

        const record = records.find(item =>

            String(item.id || item.session_id) ===

            String(id)

        );

        if (!record) {

            throw new Error(

                "Interview session not found."

            );

        }

        session = {

            ...record,

            id: record.id || record.session_id

        };

        if (record.done || record.completed) {

            resultPage(session);

        } else {

            resumeInterview(session);

        }

    } catch (error) {

        fail(error);

    }

}


// ============================================
// RESUME INCOMPLETE INTERVIEW
// ============================================

function resumeInterview(record) {

    if (!record) return;

    session = {

        ...record,

        id: record.id || record.session_id,

        limit: record.total_questions || 10

    };

    voiceEnabled = record.voice_enabled !== false;

    const question =

        record.question ||

        record.current_question ||

        record.next_question;

    if (!question) {

        fail(new Error(

            "Unable to restore the current interview question."

        ));

        return;

    }

    submittingAnswer = false;

    tmVoiceUsed = false;

    tmVoiceDuration = 0;

    tmVoiceStart = 0;

    questionStarted = Date.now();

    interviewPage(question);

}


// ============================================
// INTERVIEW SCHEDULING
// ============================================

function scheduleKey() {

    return "tm_schedule_" +

        tmEmail.toLowerCase();

}


function getSchedules() {

    try {

        const records = JSON.parse(

            localStorage.getItem(scheduleKey()) || "[]"

        );

        return Array.isArray(records)

            ? records

            : [];

    } catch {

        return [];

    }

}


function localDate() {

    const now = new Date();

    const year = now.getFullYear();

    const month = String(

        now.getMonth() + 1

    ).padStart(2, "0");

    const day = String(

        now.getDate()

    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function schedule() {

    if (!requireAuth()) return;

    page("Schedule", `

        <div class="hero">

            <small>INTERVIEW PLANNER</small>

            <h1>Schedule Your Practice</h1>

            <p>

                Organize upcoming mock interviews

                and maintain a consistent practice routine.

            </p>

        </div>


        <div class="panel">

            <h2>Create Interview Schedule</h2>


            <div class="grid">

                <label>

                    Interview Role

                    <select id="scheduleRole">

                        ${roles.map(role => `

                            <option>${esc(role)}</option>

                        `).join("")}

                    </select>

                </label>


                <label>

                    Company

                    <input

                        id="scheduleCompany"

                        placeholder="Target company">

                </label>


                <label>

                    Interview Date

                    <input

                        id="scheduleDate"

                        type="date"

                        min="${localDate()}"

                        value="${localDate()}">

                </label>


                <label>

                    Interview Time

                    <input

                        id="scheduleTime"

                        type="time"

                        value="18:00">

                </label>

            </div>


            <label>

                Preparation Notes

                <textarea

                    id="scheduleNotes"

                    placeholder="Topics to revise before the interview..."></textarea>

            </label>


            <button onclick="saveSchedule()">

                Save Interview Schedule

            </button>


            <p class="muted">

                Schedules are saved in this browser.

                Background notifications are not enabled.

            </p>

        </div>


        <div class="panel">

            <h2>Upcoming Interviews</h2>

            <div id="scheduleList"></div>

        </div>

    `);

    renderSchedules();

}


// ============================================
// SAVE INTERVIEW SCHEDULE
// ============================================

function saveSchedule() {

    const role = value("scheduleRole");

    const company =

        value("scheduleCompany").trim() || "General";

    const date = value("scheduleDate");

    const time = value("scheduleTime");

    const notes = value("scheduleNotes").trim();

    if (!date || !time) {

        alert("Select an interview date and time.");

        return;

    }

    const scheduledDate = new Date(

        `${date}T${time}`

    );

    if (

        Number.isNaN(scheduledDate.getTime()) ||

        scheduledDate.getTime() <= Date.now()

    ) {

        alert("Please select a future date and time.");

        return;

    }

    const records = getSchedules();

    records.push({

        id: globalThis.crypto?.randomUUID

            ? crypto.randomUUID()

            : String(Date.now()),

        role,

        company,

        date,

        time,

        notes

    });

    localStorage.setItem(

        scheduleKey(),

        JSON.stringify(records)

    );

    renderSchedules();

    if ($("scheduleNotes")) {

        $("scheduleNotes").value = "";

    }

    alert("Interview schedule saved successfully.");

}


// ============================================
// DISPLAY INTERVIEW SCHEDULES
// ============================================

function renderSchedules() {

    const output = $("scheduleList");

    if (!output) return;

    const records = getSchedules().sort(

        (a, b) =>

            new Date(`${a.date}T${a.time}`) -

            new Date(`${b.date}T${b.time}`)

    );

    if (!records.length) {

        output.innerHTML = `

            <p>No scheduled interviews yet.</p>

        `;

        return;

    }

    output.innerHTML = records.map(item => {

        const date = new Date(

            `${item.date}T${item.time}`

        );

        const expired = date.getTime() < Date.now();

        return `

            <div class="entry"

                 style="padding:20px 0">

                <h3>${esc(item.role)}</h3>


                <p>

                    Company: ${esc(item.company)}

                </p>


                <p>

                    ${esc(date.toLocaleString("en-IN"))}

                </p>


                <p style="

                    color:${expired

                        ? "#f59e0b"

                        : "#22c55e"};

                ">

                    ${expired

                        ? "Scheduled time passed"

                        : "Upcoming"}

                </p>


                ${item.notes ? `

                    <p style="white-space:pre-wrap">

                        ${esc(item.notes)}

                    </p>

                ` : ""}


                <div style="

                    display:flex;

                    gap:10px;

                    flex-wrap:wrap;

                ">

                    <button

                        data-id="${esc(item.id)}"

                        onclick="startScheduledInterview(this.dataset.id)">

                        Start Interview

                    </button>


                    <button

                        class="ghost"

                        data-id="${esc(item.id)}"

                        onclick="deleteSchedule(this.dataset.id)">

                        Delete

                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// ============================================
// START SCHEDULED INTERVIEW
// ============================================

function startScheduledInterview(id) {

    const record = getSchedules().find(

        item => item.id === id

    );

    if (!record) return;

    setup();

    if ($("role")) {

        $("role").value = record.role;

    }

    if ($("company")) {

        $("company").value = record.company;

    }

}


// ============================================
// DELETE SCHEDULE
// ============================================

function deleteSchedule(id) {

    if (!confirm("Delete this scheduled interview?")) {

        return;

    }

    const records = getSchedules().filter(

        item => item.id !== id

    );

    localStorage.setItem(

        scheduleKey(),

        JSON.stringify(records)

    );

    renderSchedules();

}


// ============================================
// DARK / LIGHT THEME
// ============================================

function applyTheme(theme) {

    const selected = theme === "light"

        ? "light"

        : "dark";

    document.documentElement.dataset.theme = selected;

    document.body.dataset.theme = selected;

    document.body.classList.toggle(

        "light",

        selected === "light"

    );

    document.body.classList.toggle(

        "light-mode",

        selected === "light"

    );

    localStorage.setItem(

        "tm_theme",

        selected

    );

    const themeButton =

        $("themeToggle") ||

        $("themeBtn");

    if (themeButton) {

        themeButton.textContent = selected === "dark"

            ? "☀ Light Mode"

            : "☾ Dark Mode";

    }

}


function toggleTheme() {

    const current =

        localStorage.getItem("tm_theme") || "dark";

    applyTheme(

        current === "dark"

            ? "light"

            : "dark"

    );

}


// ============================================
// THEME COMPATIBILITY FUNCTION
// ============================================

function theme() {

    toggleTheme();

}


// ============================================
// NAVIGATION COMPATIBILITY
// ============================================

function analytics() {

    analyticsPage();

}


function roadmap() {

    roadmapPage();

}


function overview() {

    dashboard();

}


// ============================================
// APPLICATION INITIALIZATION
// ============================================

async function initializeTalentMind() {

    console.log("TalentMind V4 initializing...");

    try {

        applyTheme(

            localStorage.getItem("tm_theme") || "dark"

        );

        if (!tmToken) {

            clearAuth();

            authPage();

            return;

        }

        setNavigation(false);

        page("Overview", `

            <div class="panel">

                <h2>Loading TalentMind V4...</h2>

                <p>Checking your account session.</p>

            </div>

        `);

        const result = await api(

            ENDPOINTS.profile

        );

        if (

            result.authenticated === false ||

            result.success === false

        ) {

            clearAuth();

            authPage();

            return;

        }

        tmEmail = result.email || tmEmail;

        sessionStorage.setItem(

            "tm_email",

            tmEmail

        );

        setNavigation(true);

        await dashboard();

        console.log("TalentMind V4 initialized.");

    } catch (error) {

        console.error(

            "Initialization error:",

            error

        );

        clearAuth();

        authPage();

        if ($("authStatus")) {

            $("authStatus").textContent =

                "Please sign in again.";

        }

    }

}


// ============================================
// CLEANUP WHEN PAGE CLOSES
// ============================================

window.addEventListener("beforeunload", () => {

    if (recognition) {

        try {

            recognition.abort();

        } catch {

            // Ignore microphone cleanup errors.

        }

    }

    window.speechSynthesis?.cancel();

});


// ============================================
// GLOBAL ERROR LOGGING
// ============================================

window.addEventListener("error", event => {

    console.error(

        "TalentMind runtime error:",

        event.message

    );

});


window.addEventListener(

    "unhandledrejection",

    event => {

        console.error(

            "TalentMind promise error:",

            event.reason

        );

    }

);


// ============================================
// START APPLICATION
// ============================================

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeTalentMind,

        { once: true }

    );

} else {

    initializeTalentMind();

}


// ============================================
// TALENTMIND V4
// END OF COMPLETE APP.JS
// ============================================




