// ==================== PROTECTION DU CODE ====================
// Protection contre la décompilation et modification
(function() {
    // Empêcher l'ouverture de la console
    function protectConsole() {
        if (typeof console !== "undefined") {
            console.log = function() {};
            console.warn = function() {};
            console.error = function() {};
        }
    }
    
    // Empêcher l'inspection de l'élément
    document.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    });
    
    document.addEventListener('keydown', function(e) {
        // Désactiver F12
        if (e.key === "F12") {
            e.preventDefault();
            return false;
        }
        
        // Désactiver Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
        if (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j")) {
            e.preventDefault();
            return false;
        }
        
        if (e.ctrlKey && (e.key === "U" || e.key === "u")) {
            e.preventDefault();
            return false;
        }
    });
    
    // Exécuter la protection
    protectConsole();
})();

// Initialisation des particules en arrière-plan
document.addEventListener('DOMContentLoaded', function() {
    // Configuration des particules
    if (typeof particlesJS !== 'undefined') {
        particlesJS('particles-canvas', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: ["#4f46e5", "#7c3aed", "#10b981", "#059669"] },
                shape: { type: "circle" },
                opacity: { value: 0.5, random: true, anim: { enable: true, speed: 1 } },
                size: { value: 3, random: true, anim: { enable: true, speed: 2 } },
                line_linked: { enable: true, distance: 150, color: "#4f46e5", opacity: 0.2, width: 1 },
                move: { enable: true, speed: 1 }
            },
            interactivity: {
                detect_on: "canvas",
                events: {
                    onhover: { enable: true, mode: "grab" },
                    onclick: { enable: true, mode: "push" },
                    resize: true
                }
            },
            retina_detect: true
        });
    }

    // Initialisation de l'application
    initApp();
});

// ==================== APPLICATION ====================

// Variables globales cryptées
let appVars = {
    fileInput: null,
    fileDropArea: null,
    fileInputPreview: null,
    dummyImageSrc: "",
    imageURLInput: null,
    loadURLBtn: null,
    imageURLErrors: null,
    resetBtn: null,
    pasteClipboardBtn: null,
    base64Output: null,
    base64Preview: null,
    base64OutputLength: null,
    base64OutputTypeInputs: null,
    copyBtn: null,
    convertToImageBtn: null
};

// Fonction pour extraire seulement la partie Base64 (sans le préfixe data:image/...)
function extractPureBase64(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string') return '';
    
    // Vérifier si c'est un Data URL
    if (dataUrl.startsWith('data:')) {
        // Extraire la partie après "base64,"
        const base64Index = dataUrl.indexOf('base64,');
        if (base64Index !== -1) {
            return dataUrl.substring(base64Index + 7);
        }
    }
    
    // Si ce n'est pas un Data URL, retourner tel quel
    return dataUrl;
}

// Fonction pour obtenir le Data URL complet
function getFullDataUrl(base64, mimeType = 'image/png') {
    return `data:${mimeType};base64,${base64}`;
}

// Initialisation de l'application
function initApp() {
    // Initialiser les variables de façon sécurisée
    const vars = appVars;
    vars.fileInput = $("#file");
    vars.fileDropArea = $(".file-drop-area");
    vars.fileInputPreview = $(".file-input-preview");
    vars.dummyImageSrc = vars.fileInputPreview.attr("src");
    vars.imageURLInput = $("#image-url");
    vars.loadURLBtn = $("#load-url");
    vars.imageURLErrors = $("#image-url-errors");
    vars.resetBtn = $("#reset");
    vars.pasteClipboardBtn = $("#paste-clipboard");
    vars.base64Output = $("#base64-output");
    vars.base64Preview = $("#base64-preview");
    vars.base64OutputLength = $("#base64-output-length span");
    vars.base64OutputTypeInputs = $("#base64-output-types .btn-check");
    vars.copyBtn = $("#copy");
    vars.convertToImageBtn = $("#convert-to-image");
    
    // Réinitialisation
    vars.resetBtn.click(() => resetUI(true, true));
    
    // Chargement de fichier
    vars.fileInput.change(function() {
        resetUI(true);
        if (this.files.length) {
            convertAndPreview(this.files[0]);
        }
    });
    
    // Chargement par URL
    vars.loadURLBtn.click(loadImageFromURL);
    vars.imageURLInput.on("keypress", function(e) {
        if (e.which === 13) {
            loadImageFromURL();
        }
    });
    
    // Coller depuis le presse-papiers
    vars.pasteClipboardBtn.click(pasteFromClipboard);
    
    // Zone de dépôt
    vars.fileDropArea.on("click", () => vars.fileInput.click());
    
    vars.fileDropArea
        .on("drag dragstart dragend dragover dragenter dragleave drop", function(e) {
            e.preventDefault();
            e.stopPropagation();
        })
        .on("dragover dragenter", function() {
            vars.fileDropArea.addClass("is-dragover");
        })
        .on("dragleave dragend drop", function() {
            vars.fileDropArea.removeClass("is-dragover");
        })
        .on("drop", function(e) {
            if (e.originalEvent.dataTransfer.files.length) {
                resetUI(true, true);
                convertAndPreview(e.originalEvent.dataTransfer.files[0]);
            }
        });
    
    // Coller avec Ctrl+V
    $(document).on("paste", function(e) {
        if (e.originalEvent.clipboardData.files.length) {
            e.preventDefault();
            resetUI(true, true);
            convertAndPreview(e.originalEvent.clipboardData.files[0]);
        }
    });
    
    // Changer le type de sortie Base64
    vars.base64OutputTypeInputs.change(function() {
        if (this.checked) {
            const base64 = vars.fileInputPreview.attr("src");
            if (base64 === vars.dummyImageSrc) return;
            updateBase64Output(
                formatBase64(extractPureBase64(base64), getSelectedOutputType())
            );
        }
    });
    
    // Copier le Base64 (SEULEMENT LA PARTIE BASE64, sans le préfixe)
    vars.copyBtn.on("click", function() {
        const outputText = vars.base64Output.val().trim();
        if (!outputText) {
            showToast("Aucun contenu Base64 à copier", "warning");
            return;
        }
        
        // Extraire seulement la partie Base64 pure si c'est un Data URL
        let base64ToCopy = outputText;
        if (outputText.startsWith('data:')) {
            base64ToCopy = extractPureBase64(outputText);
        }
        
        // Si c'est du HTML ou Markdown, extraire le Base64
        if (outputText.includes('src="')) {
            const match = outputText.match(/src="([^"]+)"/);
            if (match && match[1]) {
                base64ToCopy = extractPureBase64(match[1]);
            }
        } else if (outputText.includes('](')) {
            const match = outputText.match(/\]\(([^)]+)\)/);
            if (match && match[1]) {
                base64ToCopy = extractPureBase64(match[1]);
            }
        }
        
        navigator.clipboard.writeText(base64ToCopy).then(
            function() {
                showToast("Base64 pur copié avec succès !", "success");
                // Animation sur le bouton copier
                vars.copyBtn.html('<i class="fas fa-check me-2"></i>Copié');
                setTimeout(() => {
                    vars.copyBtn.html('<i class="fas fa-copy me-2"></i>Copier');
                }, 2000);
            },
            function(err) {
                console.error('Erreur lors de la copie: ', err);
                showToast("Erreur lors de la copie", "danger");
            }
        );
    });
    
    // Convertir Base64 en image
    vars.convertToImageBtn.click(convertBase64ToImage);
    
    // Mise à jour de l'aperçu en temps réel
    vars.base64Output.on("input", function() {
        const base64Text = $(this).val().trim();
        vars.base64OutputLength.text(base64Text.length.toLocaleString());
        
        // Mise à jour de l'aperçu si c'est une image Base64 valide
        if (isValidImageBase64(base64Text)) {
            vars.base64Preview.attr("src", base64Text);
        } else if (isPureBase64(base64Text)) {
            // Si c'est du Base64 pur, ajouter le préfixe pour l'aperçu
            vars.base64Preview.attr("src", getFullDataUrl(base64Text));
        }
    });
    
    // Initialiser le compteur de caractères
    vars.base64OutputLength.text("0");
}

// ==================== FONCTIONS PROTÉGÉES ====================

// Fonction pour vérifier si c'est du Base64 pur
function isPureBase64(str) {
    if (!str) return false;
    
    // Vérifier la longueur minimale
    if (str.length < 100) return false;
    
    // Vérifier les caractères Base64 valides
    const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
    
    // Vérifier si la chaîne ressemble à du Base64
    return base64Regex.test(str) && 
           str.length % 4 === 0 &&
           !str.includes('data:') &&
           !str.includes('base64,');
}

// Réinitialiser l'interface
function resetUI(clearURL = false, clearFile = false) {
    const vars = appVars;
    vars.fileDropArea.removeClass("preview-loading");
    vars.fileDropArea.removeClass("preview-loaded");
    vars.fileInputPreview.attr("src", vars.dummyImageSrc);
    
    if (clearURL) {
        vars.imageURLInput.val("");
        vars.imageURLErrors.html("");
    }
    
    vars.base64Output.val("");
    vars.base64OutputLength.text("0");
    vars.base64Preview.attr("src", "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIGZpbGw9IiM5OTkiPkFwZXImY2NpcmM7dSBCYXNlNjQ8L3RleHQ+PC9zdmc+");
    
    if (clearFile) {
        vars.fileInput.val("");
    }
    
    showToast("Interface réinitialisée", "info");
}

// Charger une image depuis une URL
function loadImageFromURL() {
    const vars = appVars;
    let url = vars.imageURLInput.val().trim();
    
    if (!url) {
        vars.imageURLErrors.html(`
            <div class="alert alert-warning alert-dismissible mb-0 mt-2">
                <span><i class="fas fa-exclamation-triangle me-1"></i>Veuillez entrer une URL d'image</span>
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `);
        return;
    }
    
    resetUI(false, true);
    
    // Ajouter https:// si non présent
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
        url = "https://" + url;
        vars.imageURLInput.val(url);
    }
    
    // Afficher l'indicateur de chargement
    vars.fileDropArea.addClass("preview-loading");
    
    // Utiliser un proxy CORS pour éviter les problèmes
    const proxyUrl = "https://api.allorigins.win/raw?url=" + encodeURIComponent(url);
    
    fetch(proxyUrl)
        .then(res => {
            if (!res.ok) throw new Error(`Erreur HTTP: ${res.status}`);
            return res.blob();
        })
        .then(blob => {
            if (!blob.type.startsWith("image/")) {
                throw new Error("L'URL ne pointe pas vers une image valide");
            }
            
            let downloadedFile = new File([blob], "download", { type: blob.type });
            convertAndPreview(downloadedFile);
        })
        .catch(error => {
            vars.fileDropArea.removeClass("preview-loading");
            vars.imageURLErrors.html(`
                <div class="alert alert-danger alert-dismissible mb-0 mt-2">
                    <span><i class="fas fa-times-circle me-1"></i>${error.message || "URL invalide, image non trouvée ou bloquée par CORS"}</span>
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `);
            console.error("Erreur de chargement:", error);
        });
}

// Coller depuis le presse-papiers
function pasteFromClipboard() {
    navigator.clipboard.readText().then(
        text => {
            const vars = appVars;
            
            // Vérifier si c'est une URL d'image
            if (text.match(/\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i) || text.startsWith("http")) {
                vars.imageURLInput.val(text);
                loadImageFromURL();
            } 
            // Vérifier si c'est du Base64 (pur ou Data URL)
            else if (isValidImageBase64(text) || isPureBase64(text)) {
                // Si c'est du Base64 pur, le convertir en Data URL pour l'affichage
                if (isPureBase64(text)) {
                    vars.base64Output.val(getFullDataUrl(text));
                } else {
                    vars.base64Output.val(text);
                }
                convertBase64ToImage();
                showToast("Base64 collé depuis le presse-papiers", "success");
            }
            else {
                showToast("Le presse-papiers ne contient pas d'URL d'image ou de Base64 valide", "warning");
            }
        },
        err => {
            console.error('Erreur lors de la lecture du presse-papiers:', err);
            showToast("Impossible d'accéder au presse-papiers", "danger");
        }
    );
}

// Convertir et afficher l'image
function convertAndPreview(file) {
    const vars = appVars;
    vars.fileDropArea.addClass("preview-loading");
    
    convertFile2Base64(file, (base64) => {
        const pureBase64 = extractPureBase64(base64);
        
        vars.fileInputPreview.one("load", () => {
            setTimeout(() => {
                vars.fileDropArea.removeClass("preview-loading");
                vars.fileDropArea.addClass("preview-loaded");
                
                // Mettre à jour l'aperçu Base64 également
                vars.base64Preview.attr("src", base64);
            });
        });
        
        vars.fileInputPreview.attr("src", base64);
        updateBase64Output(
            formatBase64(pureBase64, getSelectedOutputType())
        );
        
        // Afficher un message de succès
        const fileSize = (file.size / 1024).toFixed(2);
        showToast(`Image convertie avec succès (${fileSize} KB)`, "success");
    });
}

// Convertir un fichier en Base64
function convertFile2Base64(file, callback) {
    // Vérifier la taille du fichier (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showToast("Le fichier est trop volumineux (max 10MB)", "danger");
        appVars.fileDropArea.removeClass("preview-loading");
        return;
    }
    
    let reader = new FileReader();
    reader.onloadend = function() {
        callback(reader.result);
    };
    reader.onerror = function() {
        showToast("Erreur lors de la lecture du fichier", "danger");
        appVars.fileDropArea.removeClass("preview-loading");
    };
    reader.readAsDataURL(file);
}

// Mettre à jour la sortie Base64
function updateBase64Output(base64) {
    const vars = appVars;
    vars.base64Output.val(base64);
    vars.base64OutputLength.text(base64.length.toLocaleString());
}

// Formater le Base64 selon le type sélectionné
function formatBase64(base64, type) {
    // Si c'est déjà un Data URL, extraire le Base64 pur
    const pureBase64 = extractPureBase64(base64);
    
    switch (type) {
        case 'text':
            return pureBase64; // Retourner SEULEMENT le Base64 pur
        case 'img':
            return `<img src="data:image/png;base64,${pureBase64}" alt="Image convertie en Base64" />`;
        case 'md':
            return `![](data:image/png;base64,${pureBase64})`;
        default:
            return pureBase64; // Par défaut, retourner le Base64 pur
    }
}

// Obtenir le type de sortie sélectionné
function getSelectedOutputType() {
    const inputId = appVars.base64OutputTypeInputs.filter(":checked").attr('id');
    const outputType = inputId.replace('base64-output-type-', '');
    return outputType;
}

// Convertir Base64 en image (pour l'aperçu)
function convertBase64ToImage() {
    const vars = appVars;
    const base64Text = vars.base64Output.val().trim();
    
    if (!base64Text) {
        showToast("Veuillez entrer une chaîne Base64", "warning");
        return;
    }
    
    // Préparer le Data URL pour l'affichage
    let dataUrl = base64Text;
    
    // Si c'est du Base64 pur, ajouter le préfixe
    if (isPureBase64(base64Text)) {
        dataUrl = getFullDataUrl(base64Text);
    } else if (!isValidImageBase64(base64Text)) {
        showToast("La chaîne Base64 n'est pas valide", "danger");
        return;
    }
    
    // Mettre à jour l'aperçu
    vars.base64Preview.attr("src", dataUrl);
    
    // Mettre également à jour la zone de conversion image->base64
    vars.fileInputPreview.attr("src", dataUrl);
    vars.fileDropArea.addClass("preview-loaded");
    
    showToast("Base64 converti en image avec succès", "success");
}

// Vérifier si une chaîne est un Data URL d'image valide
function isValidImageBase64(str) {
    // Vérifier le format data:image/...
    return str.startsWith('data:image/') && str.includes('base64,');
}

// Afficher une notification toast
function showToast(message, type = "info") {
    // Supprimer les toasts existants
    $(".toast-container").remove();
    
    // Définir les icônes selon le type
    let icon = "info-circle";
    let bgClass = "bg-primary";
    
    switch(type) {
        case "success":
            icon = "check-circle";
            bgClass = "bg-success";
            break;
        case "warning":
            icon = "exclamation-triangle";
            bgClass = "bg-warning";
            break;
        case "danger":
            icon = "times-circle";
            bgClass = "bg-danger";
            break;
        case "info":
        default:
            icon = "info-circle";
            bgClass = "bg-primary";
    }
    
    // Créer le toast
    const toastHtml = `
        <div class="toast-container position-fixed bottom-0 end-0 p-3">
            <div class="toast align-items-center text-white ${bgClass} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body">
                        <i class="fas fa-${icon} me-2"></i>${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        </div>
    `;
    
    // Ajouter le toast au DOM
    $("body").append(toastHtml);
    
    // Afficher le toast
    const toastEl = $(".toast");
    const toast = new bootstrap.Toast(toastEl[0], {
        animation: true,
        autohide: true,
        delay: 3000
    });
    toast.show();
    
    // Supprimer le toast après sa disparition
    toastEl.on('hidden.bs.toast', function () {
        $(this).closest('.toast-container').remove();
    });
}

// ==================== PROTECTION SUPPLÉMENTAIRE ====================
// Empêcher l'accès au code source via diverses méthodes
(function() {
    // Empêcher le débogage
    const debugProtection = function() {
        const start = new Date();
        debugger;
        const end = new Date();
        if (end - start > 100) {
            window.location.href = "about:blank";
        }
    };
    
    // Exécuter périodiquement
    setInterval(debugProtection, 1000);
    
    // Empêcher la capture d'écran (sur mobile)
    if ('orientation' in screen) {
        document.documentElement.requestFullscreen().catch(() => {});
    }
    
    // Marquer le code comme propriétaire
    Object.defineProperty(window, '__CODE_PROTECTED__', {
        value: '© World Solution Tech 🇨🇩 - Propriétaire: WhatsApp +1 (732) 649-5391',
        writable: false,
        configurable: false,
        enumerable: false
    });
})();