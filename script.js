// --- PRELOADER & CINEMATIC BOOT --- //
const preloader = document.getElementById('preloader');
const loaderOutput = document.getElementById('loader-output');

const bootSequence = [
    "> system checks initiated...",
    "> loading AI models... done.",
    "> calibrating neural networks...",
    "> rendering interactive environment...",
    "> booting MahekOS...",
    "> Access Granted. Welcome."
];

let bootIndex = 0;
function playBootSequence() {
    if (!loaderOutput) return;
    if (bootIndex < bootSequence.length) {
        const p = document.createElement('p');
        p.textContent = bootSequence[bootIndex];
        loaderOutput.appendChild(p);
        bootIndex++;
        // Random typing speed between 100ms and 300ms
        setTimeout(playBootSequence, Math.random() * 200 + 100);
    } else {
        setTimeout(() => {
            preloader.classList.add('hidden');
        }, 800);
    }
}
window.addEventListener('load', () => {
    playBootSequence();
});

// --- AUDIO SYSTEM (Web Audio API Synthesizer) --- //
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playSound(type) {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'tick') {
        // Subtle tick for hovering project cards
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === 'pop') {
        // Soft UI pop for dropping draggable stickers
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'whoosh') {
        // Smooth whoosh for opening modal window
        // White noise approximation
        const bufferSize = audioCtx.sampleRate * 0.5; // 0.5 seconds of noise
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        
        const bandpass = audioCtx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(400, audioCtx.currentTime);
        bandpass.frequency.linearRampToValueAtTime(2000, audioCtx.currentTime + 0.2);
        
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.0, audioCtx.currentTime);
        noiseGain.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.1);
        noiseGain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.3);
        
        noise.connect(bandpass);
        bandpass.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        
        noise.start(audioCtx.currentTime);
    }
}

// --- THREE.JS INTERACTIVE PARTICLE BACKGROUND --- //
if (typeof THREE !== 'undefined') {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('bg-canvas'), alpha: true, antialias: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Create particles
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 800; // number of particles
    const posArray = new Float32Array(particlesCount * 3);
    const originalPosArray = new Float32Array(particlesCount * 3);
    const velocities = new Float32Array(particlesCount * 3);
    
    for(let i = 0; i < particlesCount * 3; i++) {
        posArray[i] = (Math.random() - 0.5) * 20;
        originalPosArray[i] = posArray[i];
        velocities[i] = 0;
    }
    
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    
    // Subtle, small blue/grey particles matching the accent color but faintly
    const particlesMaterial = new THREE.PointsMaterial({
        size: 0.04,
        color: 0x2563eb,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending
    });
    
    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);
    
    camera.position.z = 3;
    
    // Mouse interaction
    let mouseX = 0;
    let mouseY = 0;
    
    document.addEventListener('mousemove', (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    });
    
    const clock = new THREE.Clock();
    
    function animateParticles() {
        requestAnimationFrame(animateParticles);
        const elapsedTime = clock.getElapsedTime();
        
        // Generate raycaster from mouse
        const vector = new THREE.Vector3(mouseX, mouseY, 0.5);
        vector.unproject(camera);
        const dir = vector.sub(camera.position).normalize();
        const distance = -camera.position.z / dir.z; // Plane z=0
        const mousePos = camera.position.clone().add(dir.multiplyScalar(distance));

        const positions = particlesMesh.geometry.attributes.position.array;
        
        for(let i = 0; i < particlesCount; i++) {
            const ix = i * 3;
            const iy = i * 3 + 1;
            const iz = i * 3 + 2;

            const ox = originalPosArray[ix];
            const oy = originalPosArray[iy];
            
            let px = positions[ix];
            let py = positions[iy];
            
            const targetY = oy + Math.sin(elapsedTime * 0.5 + ox) * 0.2;
            
            const dx = px - mousePos.x;
            const dy = py - mousePos.y;
            const distSq = dx*dx + dy*dy;
            
            const magnetRadius = 3.0; // Subtle magnetic field
            
            if (distSq < magnetRadius) {
                const force = (magnetRadius - distSq) / magnetRadius;
                // Softly push particles away
                velocities[ix] += dx * force * 0.01;
                velocities[iy] += dy * force * 0.01;
            }
            
            // Return to original pos
            velocities[ix] += (ox - px) * 0.02;
            velocities[iy] += (targetY - py) * 0.02;
            
            velocities[ix] *= 0.90; // friction
            velocities[iy] *= 0.90;
            
            positions[ix] += velocities[ix];
            positions[iy] += velocities[iy];
        }
        
        particlesMesh.geometry.attributes.position.needsUpdate = true;
        
        // Soft overall rotation
        particlesMesh.rotation.y = Math.sin(elapsedTime * 0.2) * 0.1;
        particlesMesh.rotation.x = Math.sin(elapsedTime * 0.3) * 0.05;

        renderer.render(scene, camera);
    }
    animateParticles();
    
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Draggable Stickers with Throw Physics
const stickers = document.querySelectorAll('.ns-sticker');

stickers.forEach(sticker => {
    let isDragging = false;
    let currentX = 0;
    let currentY = 0;
    let initialX, initialY, xOffset = 0, yOffset = 0;

    sticker.style.cursor = 'grab';

    sticker.addEventListener('mousedown', dragStart);
    document.addEventListener('mouseup', dragEnd);
    document.addEventListener('mousemove', drag);

    function dragStart(e) {
        if (e.target === sticker || sticker.contains(e.target)) {
            e.preventDefault(); // Prevent text selection/image dragging behaviors
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
            isDragging = true;
            sticker.style.cursor = 'grabbing';
            sticker.style.zIndex = 100;
            sticker.style.transition = 'none';
        }
    }

    function dragEnd(e) {
        if (!isDragging) return;
        playSound('pop');
        initialX = currentX;
        initialY = currentY;
        isDragging = false;
        sticker.style.cursor = 'grab';
        sticker.style.zIndex = 15;
        sticker.style.transition = 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        sticker.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) ${getInitialTransform(sticker)}`;
    }

    function drag(e) {
        if (isDragging) {
            e.preventDefault();
            currentX = e.clientX - initialX;
            currentY = e.clientY - initialY;
            xOffset = currentX;
            yOffset = currentY;
            sticker.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) scale(1.1) ${getInitialTransform(sticker)}`;
        }
    }
});

function getInitialTransform(el) {
    if (el.classList.contains('s1')) return 'rotate(-10deg)';
    if (el.classList.contains('s2')) return 'rotate(15deg)';
    if (el.classList.contains('s3')) return 'rotate(12deg)';
    if (el.classList.contains('s4')) return 'rotate(-8deg)';
    if (el.classList.contains('s5')) return 'rotate(-15deg)';
    if (el.classList.contains('s6')) return 'rotate(20deg)';
    return 'rotate(0deg)';
}


// Intersection Observer for Smooth Section Reveal
const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

const fadeSections = document.querySelectorAll('.fade-in');
fadeSections.forEach(section => {
    observer.observe(section);
});

// Interactive Developer Terminal Animation
const terminalBody = document.getElementById('terminal-body');
const terminalOutput = document.getElementById('terminal-output');
const typingTextElement = document.querySelector('.typing-text');
const originalText = "./run_hobbies.sh --verbose";
let typed = false;

if (terminalBody) {
    const terminalObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !typed) {
                typed = true;
                typingTextElement.textContent = "";
                startTyping(originalText, 0);
            }
        });
    }, { threshold: 0.5 });
    
    terminalObserver.observe(terminalBody);
}

function startTyping(text, index) {
    if (index < text.length) {
        typingTextElement.textContent += text.charAt(index);
        setTimeout(() => startTyping(text, index + 1), 100);
    } else {
        setTimeout(() => {
            typingTextElement.style.borderRight = "none";
            terminalOutput.style.display = "block";
            terminalOutput.innerHTML = `
                <p>> Loading developer modules...</p>
                <p>> <span class="highlight">Status:</span> Fully Caffeinated ☕</p>
                <p>> <span class="highlight">Current Focus:</span> AI, Computer Vision, & Building Cool Stuff</p>
                <p>> <span class="highlight">Hobbies:</span></p>
                <p>  - Creativity</p>
                <p>  - Traveling & Exploring New Places</p>
                <p>  - Volunteering / Social Impact Activities</p>
                <p>  - Playing Carrom</p>
                <p>> <span class="highlight">System Check:</span> All systems nominal.</p>
            `;
        }, 500);
    }
}

// Project Modal Logic
const projectData = {
    1: {
        title: "HackTrack – AI-Powered Hackathon Management Platform",
        techStack: "React.js, Tailwind CSS, Node.js, Express.js, MongoDB, NLP, Computer Vision, GitHub API, JWT",
        innerContent: `HackTrack is an intelligent platform designed to simplify the process of managing hackathons for both participants and organizers. Traditional hackathons require organizers to manually review hundreds of project submissions, which can be time-consuming and difficult to scale.<br><br>This platform introduces an AI-assisted evaluation pipeline that analyzes multiple aspects of project submissions.<br><br>Participants can register teams, manage members, and submit their projects with descriptions, GitHub repositories, and demo links. The system then evaluates these submissions using Natural Language Processing to analyze project descriptions, computer vision models to assess UI design quality, and GitHub API insights to examine repository activity and contributions.<br><br>An organizer dashboard allows administrators to review projects, monitor participation statistics, and declare results while combining AI insights with manual review.<br><br>By automating a large part of the evaluation workflow, HackTrack helps organizers run hackathons more efficiently while ensuring a fair and scalable selection process.`
    },
    2: {
        title: "Disease Prediction & Medical Recommendation System",
        techStack: "Python, Flask, scikit-learn, Random Forest, Pandas, NumPy, HTML, CSS, Bootstrap",
        innerContent: `This project focuses on building an AI-powered healthcare assistant that helps users understand potential health conditions through an interactive chatbot interface.<br><br>The system collects information such as age, gender, and symptoms through a conversational flow. A Random Forest machine learning model trained on symptom-disease datasets analyzes the input symptoms and predicts possible diseases.<br><br>To improve usability, the platform includes fuzzy symptom matching, which automatically corrects misspelled symptoms and improves prediction accuracy.<br><br>After predicting the condition, the system generates detailed health recommendations including medication suggestions, dietary guidance, exercise routines, and preventive precautions.<br><br>The chatbot interface creates a user-friendly interaction that makes the system feel like a digital health assistant rather than a traditional form-based application.<br><br>This project demonstrates how machine learning and conversational interfaces can improve access to preliminary health insights.`
    },
    3: {
        title: "WasteNot – Food Donation Platform",
        techStack: "React.js, Node.js, Express.js, MongoDB, HTML, CSS, JavaScript, REST APIs",
        innerContent: `WasteNot is a platform designed to address the issue of food wastage by connecting donors with organizations that can distribute surplus food to people in need.<br><br>The platform supports three user roles — Donor, NGO, and Admin, each with a dedicated dashboard and permissions.<br><br>Donors can create food donation listings by specifying food type, quantity, and pickup details. NGOs can browse available donations, accept requests, and coordinate the collection process.<br><br>The system tracks donations through a workflow that includes pending, accepted, picked-up, and delivered stages, ensuring transparency throughout the process.<br><br>Administrators can monitor platform activity, manage users, and oversee donation flows.<br><br>By creating a centralized system for food donations, WasteNot helps improve coordination between donors and NGOs while reducing food waste.`
    },
    4: {
        title: "Presence+ Smart Attendance System",
        techStack: "HTML, CSS, JavaScript, Face API, GPS API",
        innerContent: `Presence+ is a secure attendance management system designed to eliminate common issues such as proxy attendance and manual record-keeping.<br><br>The platform uses facial recognition powered by Face API to automatically identify students and mark attendance. To prevent misuse through photos or screenshots, a liveness detection mechanism ensures that the system recognizes a real person.<br><br>Each lecture session generates a unique QR code, which students scan before marking attendance to verify that they are attending the correct class.<br><br>The system also integrates GPS-based validation, ensuring that attendance can only be recorded when the user is physically present at the lecture location.<br><br>A web dashboard provides administrators and students with insights such as attendance history, statistics, and calendar-based tracking.<br><br>This system demonstrates how biometric verification and location-based technologies can create a more reliable and automated attendance process.`
    },
    5: {
        title: "Pariwar+ – AI Family Health Management Platform",
        techStack: "Python, Flask, React.js, NLP, Transformers, OpenCV, Face API",
        innerContent: `Pariwar+ is a comprehensive digital platform designed to help families organize, monitor, and understand their health information more effectively.<br><br>The system allows users to securely store medical records, prescriptions, and health history for multiple family members in one centralized location.<br><br>It integrates machine learning models to predict potential health conditions based on symptoms entered by users.<br><br>To make medical reports easier to understand, the platform uses transformer-based NLP models such as T5/BART to generate simplified summaries of complex medical documents.<br><br>Additional features include smart reminders for medications and appointments, emergency health cards for quick access to critical medical information, and visual health insights that help users track medical history over time.<br><br>The platform demonstrates how AI and natural language processing can simplify complex healthcare information and improve personal health management.`
    },
    6: {
        title: "Structural Mobility Optimization Model",
        techStack: "Python, Statsmodels, Time-Series Analysis, SARIMAX",
        innerContent: `This project focuses on analyzing urban transportation demand using time-series forecasting techniques.<br><br>Using a dataset containing over 15,000 mobility and traffic records from the Dubai RTA dataset, the project identifies structural demand changes across urban transport corridors.<br><br>A SARIMAX forecasting model was developed to capture demand trends, seasonal patterns, and potential regime shifts that traditional models might overlook.<br><br>By detecting these changes in mobility patterns, the model can help urban planners and transportation authorities anticipate demand fluctuations and optimize resource allocation.<br><br>The analysis demonstrates how data-driven forecasting models can support smarter urban mobility planning and infrastructure management.`
    }
};

const projectCards = document.querySelectorAll('.project-card');
const modalOverlay = document.getElementById('project-modal');
const modalClose = document.querySelector('.modal-close');
const modalBodyContent = document.getElementById('modal-body-content');

if (projectCards.length > 0 && modalOverlay) {
    projectCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            playSound('tick');
        });
        const btn = card.querySelector('.view-work-btn');
        if (btn) {
            btn.addEventListener('click', (e) => {
                const projectId = card.getAttribute('data-id');
                const data = projectData[projectId];
                
                if (data) {
                    playSound('whoosh');
                    modalBodyContent.innerHTML = `
                        <div class="modal-header-visual">
                            <h3 class="modal-beautiful-title">${data.title}</h3>
                            <div class="modal-tech-pills">
                                ${data.techStack.split(',').map(tech => `<span class="tech-pill">${tech.trim()}</span>`).join('')}
                            </div>
                        </div>
                        <div class="modal-beautiful-body">
                            <div class="highlight-box">
                                <h4><i class="fa-solid fa-circle-info"></i> Project Details</h4>
                                <p>${data.innerContent}</p>
                            </div>
                        </div>
                    `;
                    modalOverlay.classList.add('active');
                    document.body.style.overflow = 'hidden'; // Prevent background scrolling
                }
            });
        }
    });

    modalClose.addEventListener('click', () => {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = 'auto'; // Restore scrolling
    });

    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            modalOverlay.classList.remove('active');
            document.body.style.overflow = 'auto';
        }
    });
}

// Interactive Skill Highlighting
const allTags = document.querySelectorAll('.tags span');
allTags.forEach(tag => {
    tag.addEventListener('mouseenter', () => {
        const tagText = tag.textContent.trim();
        allTags.forEach(otherTag => {
            if (otherTag.textContent.trim() === tagText) {
                otherTag.classList.add('highlight-tag');
                const parentCard = otherTag.closest('.project-card');
                if (parentCard) parentCard.classList.add('highlight-card');
            }
        });
    });
    tag.addEventListener('mouseleave', () => {
        allTags.forEach(otherTag => {
            otherTag.classList.remove('highlight-tag');
            const parentCard = otherTag.closest('.project-card');
            if (parentCard) parentCard.classList.remove('highlight-card');
        });
    });
});

// 3D Tilt Effect on Project Cards
if (typeof VanillaTilt !== 'undefined') {
    VanillaTilt.init(document.querySelectorAll(".project-card"), {
        max: 5,
        speed: 400,
        glare: true,
        "max-glare": 0.15,
        scale: 1.02
    });
}
