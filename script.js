document.addEventListener('DOMContentLoaded', () => {

    // Referencias a los lienzos y sus contextos 2D
    const canvas = document.getElementById('lienzoPrincipal');
    const ctx = canvas.getContext('2d');

    // Canvas secundario para ver la previsualización de lo que vamos dibujando
    const canvasPreview = document.getElementById('lienzoPreview');
    const previewCtx = canvasPreview.getContext('2d');

    // Elementos de la barra de información
    const coordenadas = document.getElementById('coordenadas');
    const dimensionesLienzo = document.getElementById('dimensionesLienzo');
    const infoHerramienta = document.getElementById('infoHerramienta');

    // Botones del menú principal
    const btnNuevo = document.getElementById('btnNuevo');
    const btnAbrir = document.getElementById('btnAbrir');
    const inputArchivo = document.getElementById('inputArchivo');
    const btnGuardarModal = document.getElementById('btnGuardarModal');
    const btnLimpiar = document.getElementById('btnLimpiar');

    // Controles para el color y el grosor del pincel
    const colorActualIndicador = document.getElementById('colorActualIndicador');
    const inputColorPersonalizado = document.getElementById('inputColorPersonalizado');
    const paletaColores = document.getElementById('paletaColores');
    const inputGrosor = document.getElementById('inputGrosor');
    const grosorValor = document.getElementById('grosorValor');
    const checkRellenoFigura = document.getElementById('checkRellenoFigura');

    // Botones de las herramientas
    const toolButtons = document.querySelectorAll('.tool-btn[data-tool]');

    // Modales para crear nuevo lienzo o guardar
    const modalNuevo = document.getElementById('modalNuevo');
    const modalGuardar = document.getElementById('modalGuardar');

    // Variables para controlar el estado del dibujo
    let herramienta = 'lapiz';
    let color = '#000000';
    let colorFondo = '#ffffff';
    let grosor = 3;
    let relleno = false;

    // Coordenadas y banderas para el mouse
    let dibujando = false;
    let xInicio = 0;
    let yInicio = 0;
    let xUltimo = 0;
    let yUltimo = 0;

    // Variables para la curva (paso 1: trazar la recta, paso 2: arquearla)
    let curvaPaso = 0;
    let curvaX0 = 0;
    let curvaY0 = 0;
    let curvaX1 = 0;
    let curvaY1 = 0;
    let curvaDibujandoLinea = false;
    let curvaAjustando = false;

    // Función para definir el tamaño y color de fondo del lienzo
    function configurarLienzo(ancho, alto, fondo) {
        canvas.width = ancho;
        canvas.height = alto;
        canvasPreview.width = ancho;
        canvasPreview.height = alto;

        colorFondo = fondo;

        // Pintamos el fondo inicial
        ctx.fillStyle = colorFondo;
        ctx.fillRect(0, 0, ancho, alto);

        dimensionesLienzo.innerHTML = ancho + ' × ' + alto + ' px';
    }

    // Tamaño por defecto al abrir la página
    configurarLienzo(900, 550, '#ffffff');

    // Dibuja un punto azul guía con contorno blanco
    function dibujarPuntoGuia(contexto, x, y) {
        contexto.save();
        contexto.beginPath();
        contexto.arc(x, y, Math.max(5, Number(grosor) + 2), 0, Math.PI * 2);
        contexto.fillStyle = '#0078d7';
        contexto.fill();
        contexto.lineWidth = 2;
        contexto.strokeStyle = '#ffffff';
        contexto.stroke();
        contexto.restore();
    }

    // Muestra cómo va quedando la curva mientras movemos el ratón
    function previsualizarCurva(mx, my) {
        let midX = (curvaX0 + curvaX1) / 2;
        let midY = (curvaY0 + curvaY1) / 2;
        // Calculamos el punto de control para que la curva pase justo por el cursor
        let cpx = 2 * mx - midX;
        let cpy = 2 * my - midY;

        previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
        previewCtx.save();
        previewCtx.strokeStyle = color;
        previewCtx.lineWidth = grosor;
        previewCtx.lineCap = 'round';
        previewCtx.beginPath();
        previewCtx.moveTo(curvaX0, curvaY0);
        previewCtx.quadraticCurveTo(cpx, cpy, curvaX1, curvaY1);
        previewCtx.stroke();
        previewCtx.restore();

        // El punto azul sigue la línea de la curva
        dibujarPuntoGuia(previewCtx, mx, my);
    }

    // Al presionar el ratón o tocar la pantalla
    function iniciarAccion(x, y) {
        xInicio = x;
        yInicio = y;
        xUltimo = x;
        yUltimo = y;

        if (herramienta === 'curva') {
            if (curvaPaso === 0) {
                // Paso 1: definimos los extremos de la línea recta
                curvaX0 = x;
                curvaY0 = y;
                curvaDibujandoLinea = true;
                dibujando = true;
            } else if (curvaPaso === 1) {
                // Paso 2: empezamos a arquear la curvatura
                curvaAjustando = true;
                dibujando = true;
                previsualizarCurva(x, y);
            }
            return;
        }

        dibujando = true;

        if (herramienta === 'lapiz') {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = color;
            ctx.lineWidth = grosor;
            ctx.lineCap = 'round';
            ctx.stroke();
        }
    }

    // Al mover el ratón o arrastrar el dedo
    function moverAccion(x, y) {
        coordenadas.innerHTML = 'x : ' + x + ' | y : ' + y;

        if (herramienta === 'curva') {
            if (curvaDibujandoLinea) {
                // Vista previa de la recta inicial
                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
                previewCtx.save();
                previewCtx.strokeStyle = color;
                previewCtx.lineWidth = grosor;
                previewCtx.lineCap = 'round';
                previewCtx.beginPath();
                previewCtx.moveTo(curvaX0, curvaY0);
                previewCtx.lineTo(x, y);
                previewCtx.stroke();
                previewCtx.restore();
            } else if (curvaAjustando) {
                // Vista previa de la curva doblándose
                previsualizarCurva(x, y);
            }
            return;
        }

        if (dibujando) {
            if (herramienta === 'lapiz') {
                // Trazado libre uniendo puntos continuos
                ctx.beginPath();
                ctx.moveTo(xUltimo, yUltimo);
                ctx.lineTo(x, y);
                ctx.strokeStyle = color;
                ctx.lineWidth = grosor;
                ctx.lineCap = 'round';
                ctx.stroke();

                xUltimo = x;
                yUltimo = y;
            } else {
                // Vista previa de las demás figuras
                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
                dibujarFigura(previewCtx, herramienta, xInicio, yInicio, x, y);
            }
        }
    }

    // Al soltar el clic o levantar el dedo
    function finalizarAccion(x, y) {
        if (herramienta === 'curva') {
            if (curvaDibujandoLinea) {
                curvaDibujandoLinea = false;
                dibujando = false;
                curvaX1 = x;
                curvaY1 = y;
                curvaPaso = 1; // Pasamos al paso 2

                // Mostramos la línea con el punto azul en el centro
                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
                previewCtx.save();
                previewCtx.strokeStyle = color;
                previewCtx.lineWidth = grosor;
                previewCtx.lineCap = 'round';
                previewCtx.beginPath();
                previewCtx.moveTo(curvaX0, curvaY0);
                previewCtx.lineTo(curvaX1, curvaY1);
                previewCtx.stroke();
                previewCtx.restore();

                let midX = (curvaX0 + curvaX1) / 2;
                let midY = (curvaY0 + curvaY1) / 2;
                dibujarPuntoGuia(previewCtx, midX, midY);

                infoHerramienta.innerHTML = 'Herramienta: Curva (Paso 2: Arrastra el punto azul central para arquear la curvatura)';
            } else if (curvaAjustando) {
                curvaAjustando = false;
                dibujando = false;
                curvaPaso = 0; // Reiniciamos para la siguiente curva

                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);

                let midX = (curvaX0 + curvaX1) / 2;
                let midY = (curvaY0 + curvaY1) / 2;
                let cpx = 2 * x - midX;
                let cpy = 2 * y - midY;

                // Pasamos la curva definitiva al lienzo principal
                ctx.save();
                ctx.strokeStyle = color;
                ctx.lineWidth = grosor;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(curvaX0, curvaY0);
                ctx.quadraticCurveTo(cpx, cpy, curvaX1, curvaY1);
                ctx.stroke();
                ctx.restore();

                infoHerramienta.innerHTML = 'Herramienta: Curva';
            }
            return;
        }

        if (!dibujando) return;
        dibujando = false;

        if (herramienta !== 'lapiz') {
            previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
            dibujarFigura(ctx, herramienta, xInicio, yInicio, x, y);
        }
    }

    // Eventos para el ratón
    canvas.addEventListener('mousedown', (evento) => {
        if (evento.button !== 0) return;
        iniciarAccion(evento.offsetX, evento.offsetY);
    });

    canvas.addEventListener('mousemove', (evento) => {
        if (!dibujando) {
            moverAccion(evento.offsetX, evento.offsetY);
        }
    });

    // Permite seguir dibujando o arqueando aunque el ratón llegue al borde del lienzo
    window.addEventListener('mousemove', (evento) => {
        if (dibujando) {
            const rect = canvas.getBoundingClientRect();
            const escalaX = canvas.width / rect.width;
            const escalaY = canvas.height / rect.height;
            let x = Math.round((evento.clientX - rect.left) * escalaX);
            let y = Math.round((evento.clientY - rect.top) * escalaY);
            x = Math.max(0, Math.min(canvas.width, x));
            y = Math.max(0, Math.min(canvas.height, y));
            moverAccion(x, y);
        }
    });

    window.addEventListener('mouseup', (evento) => {
        if (!dibujando && curvaPaso === 0) return;
        const rect = canvas.getBoundingClientRect();
        const escalaX = canvas.width / rect.width;
        const escalaY = canvas.height / rect.height;
        let x = Math.round((evento.clientX - rect.left) * escalaX);
        let y = Math.round((evento.clientY - rect.top) * escalaY);
        x = Math.max(0, Math.min(canvas.width, x));
        y = Math.max(0, Math.min(canvas.height, y));
        finalizarAccion(x, y);
    });

    canvas.addEventListener('mouseleave', () => {
        if (!dibujando) {
            coordenadas.innerHTML = 'x : 0 | y : 0';
        }
    });

    // Funciones y eventos para soporte en celular o tablet
    function obtenerCoordenadasTouch(e) {
        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0] || e.changedTouches[0];
        const escalaX = canvas.width / rect.width;
        const escalaY = canvas.height / rect.height;

        let x = Math.round((touch.clientX - rect.left) * escalaX);
        let y = Math.round((touch.clientY - rect.top) * escalaY);
        if (dibujando) {
            x = Math.max(0, Math.min(canvas.width, x));
            y = Math.max(0, Math.min(canvas.height, y));
        }
        return { x, y };
    }

    canvas.addEventListener('touchstart', (evento) => {
        evento.preventDefault();
        const { x, y } = obtenerCoordenadasTouch(evento);
        iniciarAccion(x, y);
    }, { passive: false });

    canvas.addEventListener('touchmove', (evento) => {
        evento.preventDefault();
        const { x, y } = obtenerCoordenadasTouch(evento);
        moverAccion(x, y);
    }, { passive: false });

    window.addEventListener('touchend', (evento) => {
        const { x, y } = obtenerCoordenadasTouch(evento);
        finalizarAccion(x, y);
    });

    // Menú desplegable para móviles
    const btnToggleToolbar = document.getElementById('btnToggleToolbar');
    const btnCloseToolbar = document.getElementById('btnCloseToolbar');
    const toolbarPanel = document.getElementById('toolbarPanel');
    const sidebarOverlay = document.getElementById('sidebarOverlay');

    function abrirToolbarMobile() {
        if (toolbarPanel) toolbarPanel.classList.add('open');
        if (sidebarOverlay) sidebarOverlay.classList.add('active');
    }

    function cerrarToolbarMobile() {
        if (toolbarPanel) toolbarPanel.classList.remove('open');
        if (sidebarOverlay) sidebarOverlay.classList.remove('active');
    }

    if (btnToggleToolbar) btnToggleToolbar.addEventListener('click', abrirToolbarMobile);
    if (btnCloseToolbar) btnCloseToolbar.addEventListener('click', cerrarToolbarMobile);
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', cerrarToolbarMobile);

    // Dibuja las figuras geométricas
    function dibujarFigura(contexto, tipo, x0, y0, x1, y1) {
        contexto.save();
        contexto.strokeStyle = color;
        contexto.fillStyle = color;
        contexto.lineWidth = grosor;
        contexto.lineCap = 'round';
        contexto.beginPath();

        switch (tipo) {
            case 'linea':
                contexto.moveTo(x0, y0);
                contexto.lineTo(x1, y1);
                contexto.stroke();
                break;

            case 'cuadrado':
                let ancho = x1 - x0;
                let alto = y1 - y0;
                if (relleno) {
                    contexto.fillRect(x0, y0, ancho, alto);
                } else {
                    contexto.strokeRect(x0, y0, ancho, alto);
                }
                break;

            case 'circulo':
                let radio = Math.hypot(x1 - x0, y1 - y0) / 2;
                let centroX = (x0 + x1) / 2;
                let centroY = (y0 + y1) / 2;
                contexto.arc(centroX, centroY, Math.max(1, radio), 0, 2 * Math.PI);
                if (relleno) {
                    contexto.fill();
                } else {
                    contexto.stroke();
                }
                break;

            case 'triangulo':
                contexto.moveTo(x0 + (x1 - x0) / 2, y0);
                contexto.lineTo(x0, y1);
                contexto.lineTo(x1, y1);
                contexto.closePath();
                if (relleno) {
                    contexto.fill();
                } else {
                    contexto.stroke();
                }
                break;
        }

        contexto.restore();
    }

    // Actualiza el color activo en la interfaz
    function cambiarColor(nuevoColor) {
        color = nuevoColor;
        colorActualIndicador.style.backgroundColor = nuevoColor;
        inputColorPersonalizado.value = nuevoColor;

        document.querySelectorAll('.color-swatch').forEach(sw => {
            if (sw.dataset.color && sw.dataset.color.toLowerCase() === nuevoColor.toLowerCase()) {
                sw.classList.add('active');
            } else {
                sw.classList.remove('active');
            }
        });
    }

    // Selección en la paleta de colores preestablecidos
    paletaColores.addEventListener('click', (evento) => {
        let swatch = evento.target.closest('.color-swatch');
        if (swatch) {
            cambiarColor(swatch.dataset.color);
        }
    });

    // Guardar colores personalizados en las ranuras
    const ranurasCustom = document.getElementById('ranurasCustom');
    let ranuraObjetivo = null;

    function guardarEnRanuraPersonalizada(colorHex, ranuraEspecifica = null) {
        if (!ranurasCustom) return;
        const slots = ranurasCustom.querySelectorAll('.custom-slot');
        let destino = ranuraEspecifica;
        if (!destino) {
            destino = Array.from(slots).find(s => s.classList.contains('empty')) || slots[0];
        }

        destino.classList.remove('empty');
        destino.style.backgroundColor = colorHex;
        destino.dataset.color = colorHex;
        destino.title = 'Color guardado: ' + colorHex;

        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        destino.classList.add('active');
    }

    inputColorPersonalizado.addEventListener('input', (evento) => {
        cambiarColor(evento.target.value);
    });

    inputColorPersonalizado.addEventListener('change', (evento) => {
        const colorElegido = evento.target.value;
        cambiarColor(colorElegido);
        guardarEnRanuraPersonalizada(colorElegido, ranuraObjetivo);
        ranuraObjetivo = null;
    });

    if (ranurasCustom) {
        ranurasCustom.addEventListener('click', (evento) => {
            const slot = evento.target.closest('.custom-slot');
            if (!slot) return;

            if (slot.classList.contains('empty')) {
                ranuraObjetivo = slot;
                inputColorPersonalizado.click();
            } else {
                cambiarColor(slot.dataset.color);
            }
        });
    }

    // Slider de grosor
    inputGrosor.addEventListener('input', (evento) => {
        grosor = parseInt(evento.target.value, 10);
        grosorValor.innerHTML = grosor + ' px';
    });

    // Checkbox para rellenar figuras
    checkRellenoFigura.addEventListener('change', (evento) => {
        relleno = evento.target.checked;
    });

    // Modo oscuro y claro
    const btnModoOscuro = document.getElementById('btnModoOscuro');
    const iconoModoOscuro = document.getElementById('iconoModoOscuro');
    const textoModoOscuro = document.getElementById('textoModoOscuro');

    if (btnModoOscuro) {
        btnModoOscuro.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const esOscuro = document.body.classList.contains('dark-mode');
            if (esOscuro) {
                iconoModoOscuro.className = 'fa-solid fa-sun';
                textoModoOscuro.innerHTML = 'Claro';
            } else {
                iconoModoOscuro.className = 'fa-solid fa-moon';
                textoModoOscuro.innerHTML = 'Oscuro';
            }
        });
    }

    // Selección de herramientas
    toolButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;

            // Reiniciamos la curva por si estaba a medias
            curvaPaso = 0;
            curvaDibujandoLinea = false;
            curvaAjustando = false;
            previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);

            toolButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            herramienta = btn.dataset.tool;

            let textoSpan = btn.querySelector('span');
            infoHerramienta.innerHTML = 'Herramienta: ' + (textoSpan ? textoSpan.innerHTML : herramienta);

            // Cerramos el menú en celular al seleccionar herramienta
            if (window.innerWidth <= 768) {
                cerrarToolbarMobile();
            }
        });
    });

    // Cancelar la curva con Escape
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && herramienta === 'curva') {
            curvaPaso = 0;
            curvaDibujandoLinea = false;
            curvaAjustando = false;
            previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
            infoHerramienta.innerHTML = 'Herramienta: Curva';
        }
    });

    // Limpiar lienzo
    btnLimpiar.addEventListener('click', () => {
        curvaPaso = 0;
        curvaDibujandoLinea = false;
        curvaAjustando = false;
        previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
        ctx.fillStyle = colorFondo;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    });

    // Crear nuevo lienzo
    btnNuevo.addEventListener('click', () => abrirModal(modalNuevo));

    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('nuevoAncho').value = btn.dataset.w;
            document.getElementById('nuevoAlto').value = btn.dataset.h;
        });
    });

    const nuevoColorInput = document.getElementById('nuevoColor');
    const nuevoColorHex = document.getElementById('nuevoColorHex');
    nuevoColorInput.addEventListener('input', (e) => {
        nuevoColorHex.innerHTML = e.target.value;
    });

    document.getElementById('btnConfirmarNuevo').addEventListener('click', () => {
        let w = parseInt(document.getElementById('nuevoAncho').value, 10) || 900;
        let h = parseInt(document.getElementById('nuevoAlto').value, 10) || 550;
        let fondo = nuevoColorInput.value || '#ffffff';

        configurarLienzo(w, h, fondo);
        cerrarModal(modalNuevo);
    });

    // Abrir imagen local
    btnAbrir.addEventListener('click', () => {
        inputArchivo.click();
    });

    inputArchivo.addEventListener('change', (e) => {
        let archivo = e.target.files[0];
        if (!archivo) return;

        let lector = new FileReader();
        lector.onload = function(evento) {
            let img = new Image();
            img.onload = function() {
                configurarLienzo(img.width, img.height, '#ffffff');
                ctx.drawImage(img, 0, 0);
                guardarEstado();
            };
            img.src = evento.target.result;
        };
        lector.readAsDataURL(archivo);
        inputArchivo.value = '';
    });

    // Guardar imagen en PNG, JPEG o WEBP
    btnGuardarModal.addEventListener('click', () => abrirModal(modalGuardar));

    document.querySelectorAll('.format-card input').forEach(radio => {
        radio.addEventListener('change', () => {
            document.querySelectorAll('.format-card').forEach(c => c.classList.remove('selected'));
            radio.closest('.format-card').classList.add('selected');
        });
    });

    document.getElementById('btnConfirmarGuardar').addEventListener('click', () => {
        let nombre = (document.getElementById('nombreArchivo').value.trim() || 'Dibujo');
        let formato = document.querySelector('input[name="formatoImagen"]:checked').value;

        let tipoMime = 'image/png';
        let extension = '.png';

        if (formato === 'jpeg') {
            tipoMime = 'image/jpeg';
            extension = '.jpg';
        } else if (formato === 'webp') {
            tipoMime = 'image/webp';
            extension = '.webp';
        }

        let enlace = document.createElement('a');
        enlace.download = nombre + extension;
        enlace.href = canvas.toDataURL(tipoMime, 0.95);
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);

        cerrarModal(modalGuardar);
    });

    // Funciones para abrir y cerrar modales
    function abrirModal(modal) {
        if (modal) modal.classList.add('active');
    }

    function cerrarModal(modal) {
        if (modal) modal.classList.remove('active');
    }

    document.querySelectorAll('.close-modal-btn, .btn-secondary').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.close || btn.closest('.modal-overlay').id;
            const modal = document.getElementById(modalId);
            cerrarModal(modal);
        });
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) cerrarModal(modal);
        });
    });
    // Referencias a los botones y modales de las herramientas completas
    const btnDeshacer = document.getElementById('btnDeshacer');
    const btnRehacer = document.getElementById('btnRehacer');
    const btnCopiar = document.getElementById('btnCopiar');
    const btnPegar = document.getElementById('btnPegar');
    const btnRecortar = document.getElementById('btnRecortar');
    const btnRotarModal = document.getElementById('btnRotarModal');
    const btnGirarModal = document.getElementById('btnGirarModal');
    const btnGraficarModal = document.getElementById('btnGraficarModal');
    const selectionMarquee = document.getElementById('selectionMarquee');

    const modalGraficar = document.getElementById('modalGraficar');
    const modalRotar = document.getElementById('modalRotar');
    const modalGirar = document.getElementById('modalGirar');
    const modalTexto = document.getElementById('modalTexto');

    // Estado del historial para deshacer y rehacer
    let historial = [];
    let indiceHistorial = -1;
    const MAX_HISTORIAL = 25;

    // Estado para selección, portapapeles y pegado
    let seleccionActiva = null;
    let portapapeles = null;
    let baseAntesDePegar = null;
    let pegadoOffsetX = 0;
    let pegadoOffsetY = 0;
    let arrastrandoPegado = false;

    // Coordenadas guardadas para insertar texto
    let textoX = 0;
    let textoY = 0;

    function actualizarBotonesHistorial() {
        if (btnDeshacer) btnDeshacer.disabled = (indiceHistorial <= 0);
        if (btnRehacer) btnRehacer.disabled = (indiceHistorial >= historial.length - 1);
    }

    function guardarEstado() {
        baseAntesDePegar = null;
        historial = historial.slice(0, indiceHistorial + 1);
        historial.push({
            imagen: ctx.getImageData(0, 0, canvas.width, canvas.height),
            ancho: canvas.width,
            alto: canvas.height,
            fondo: colorFondo
        });
        if (historial.length > MAX_HISTORIAL) {
            historial.shift();
        }
        indiceHistorial = historial.length - 1;
        actualizarBotonesHistorial();
    }

    function restaurarEstado(estado) {
        if (!estado) return;
        baseAntesDePegar = null;
        arrastrandoPegado = false;
        if (canvas.width !== estado.ancho || canvas.height !== estado.alto) {
            canvas.width = estado.ancho;
            canvas.height = estado.alto;
            canvasPreview.width = estado.ancho;
            canvasPreview.height = estado.alto;
            dimensionesLienzo.innerHTML = estado.ancho + ' × ' + estado.alto + ' px';
        }
        colorFondo = estado.fondo;
        ctx.putImageData(estado.imagen, 0, 0);
        ocultarSeleccion();
        actualizarBotonesHistorial();
    }

    function deshacer() {
        if (indiceHistorial > 0) {
            indiceHistorial--;
            restaurarEstado(historial[indiceHistorial]);
        }
    }

    function rehacer() {
        if (indiceHistorial < historial.length - 1) {
            indiceHistorial++;
            restaurarEstado(historial[indiceHistorial]);
        }
    }

    if (btnDeshacer) btnDeshacer.addEventListener('click', deshacer);
    if (btnRehacer) btnRehacer.addEventListener('click', rehacer);

    // Guardamos el lienzo inicial en blanco dentro del historial
    guardarEstado();

    // Guardar estado al limpiar o crear un nuevo lienzo
    btnLimpiar.addEventListener('click', () => {
        ocultarSeleccion();
        guardarEstado();
    });

    document.getElementById('btnConfirmarNuevo').addEventListener('click', () => {
        ocultarSeleccion();
        guardarEstado();
    });

    // Atajos de teclado Ctrl+Z y Ctrl+Y
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            deshacer();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
            e.preventDefault();
            rehacer();
        }
    });

    // Control visual del recuadro de selección
    function mostrarSeleccion(x, y, w, h) {
        if (!selectionMarquee) return;
        const escalaX = canvas.clientWidth / canvas.width;
        const escalaY = canvas.clientHeight / canvas.height;
        selectionMarquee.style.left = Math.round(x * escalaX) + 'px';
        selectionMarquee.style.top = Math.round(y * escalaY) + 'px';
        selectionMarquee.style.width = Math.round(w * escalaX) + 'px';
        selectionMarquee.style.height = Math.round(h * escalaY) + 'px';
        selectionMarquee.style.display = 'block';
    }

    function ocultarSeleccion() {
        seleccionActiva = null;
        if (selectionMarquee) {
            selectionMarquee.style.display = 'none';
        }
    }

    // Limpiar selección al cambiar a herramientas de dibujo
    toolButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.tool !== 'seleccionar') {
                ocultarSeleccion();
            }
            previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
        });
    });

    // Algoritmo de relleno por área (Flood Fill) usando getImageData y putImageData
    function hexARgba(hex) {
        const limpio = hex.replace('#', '');
        const r = parseInt(limpio.substring(0, 2), 16) || 0;
        const g = parseInt(limpio.substring(2, 4), 16) || 0;
        const b = parseInt(limpio.substring(4, 6), 16) || 0;
        return [r, g, b, 255];
    }

    function rellenarArea(x, y) {
        const ancho = canvas.width;
        const alto = canvas.height;
        const inicioX = Math.max(0, Math.min(ancho - 1, Math.floor(x)));
        const inicioY = Math.max(0, Math.min(alto - 1, Math.floor(y)));

        const datosImg = ctx.getImageData(0, 0, ancho, alto);
        const pixeles = datosImg.data;
        const idxInicio = (inicioY * ancho + inicioX) * 4;

        const rBase = pixeles[idxInicio];
        const gBase = pixeles[idxInicio + 1];
        const bBase = pixeles[idxInicio + 2];
        const aBase = pixeles[idxInicio + 3];

        const [rNuevo, gNuevo, bNuevo, aNuevo] = hexARgba(color);

        // Si el área ya tiene el mismo color no hacemos nada
        if (Math.abs(rBase - rNuevo) <= 2 && Math.abs(gBase - gNuevo) <= 2 &&
            Math.abs(bBase - bNuevo) <= 2 && Math.abs(aBase - aNuevo) <= 2) {
            return;
        }

        const tolerancia = 28;
        const visitado = new Uint8Array(ancho * alto);
        const pilaX = new Int32Array(ancho * alto);
        const pilaY = new Int32Array(ancho * alto);
        let tope = 0;

        pilaX[tope] = inicioX;
        pilaY[tope] = inicioY;
        tope++;
        visitado[inicioY * ancho + inicioX] = 1;

        while (tope > 0) {
            tope--;
            const px = pilaX[tope];
            const py = pilaY[tope];
            const idx = (py * ancho + px) * 4;

            pixeles[idx] = rNuevo;
            pixeles[idx + 1] = gNuevo;
            pixeles[idx + 2] = bNuevo;
            pixeles[idx + 3] = aNuevo;

            // Revisar los 4 vecinos (arriba, abajo, izquierda, derecha)
            const vecinos = [
                [px + 1, py],
                [px - 1, py],
                [px, py + 1],
                [px, py - 1]
            ];

            for (let i = 0; i < 4; i++) {
                const nx = vecinos[i][0];
                const ny = vecinos[i][1];
                if (nx < 0 || nx >= ancho || ny < 0 || ny >= alto) continue;

                const pos = ny * ancho + nx;
                if (visitado[pos]) continue;

                const nIdx = pos * 4;
                if (Math.abs(pixeles[nIdx] - rBase) <= tolerancia &&
                    Math.abs(pixeles[nIdx + 1] - gBase) <= tolerancia &&
                    Math.abs(pixeles[nIdx + 2] - bBase) <= tolerancia &&
                    Math.abs(pixeles[nIdx + 3] - aBase) <= tolerancia) {
                    visitado[pos] = 1;
                    pilaX[tope] = nx;
                    pilaY[tope] = ny;
                    tope++;
                }
            }
        }

        ctx.putImageData(datosImg, 0, 0);
        guardarEstado();
    }

    // Herramienta Estrella agregada a dibujarFigura
    const dibujarFiguraBase = dibujarFigura;
    dibujarFigura = function(contexto, tipo, x0, y0, x1, y1) {
        if (tipo === 'estrella') {
            contexto.save();
            contexto.strokeStyle = color;
            contexto.fillStyle = color;
            contexto.lineWidth = grosor;
            contexto.lineJoin = 'round';
            contexto.beginPath();

            const centroX = (x0 + x1) / 2;
            const centroY = (y0 + y1) / 2;
            const radioExterno = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 2);
            const radioInterno = radioExterno * 0.42;
            const puntas = 5;
            let rotacion = -Math.PI / 2;
            const paso = Math.PI / puntas;

            for (let i = 0; i < puntas * 2; i++) {
                const r = (i % 2 === 0) ? radioExterno : radioInterno;
                const vx = centroX + Math.cos(rotacion) * r;
                const vy = centroY + Math.sin(rotacion) * r;
                if (i === 0) {
                    contexto.moveTo(vx, vy);
                } else {
                    contexto.lineTo(vx, vy);
                }
                rotacion += paso;
            }

            contexto.closePath();
            if (relleno) {
                contexto.fill();
            } else {
                contexto.stroke();
            }
            contexto.restore();
            return;
        }

        dibujarFiguraBase(contexto, tipo, x0, y0, x1, y1);
    };

    // Extensión de los eventos de dibujo (Goma, Relleno, Texto, Selección, Pegar e Historial)
    const iniciarAccionBase = iniciarAccion;
    const moverAccionBase = moverAccion;
    const finalizarAccionBase = finalizarAccion;

    iniciarAccion = function(x, y) {
        xInicio = x;
        yInicio = y;
        xUltimo = x;
        yUltimo = y;

        if (herramienta === 'rellenar') {
            dibujando = false;
            rellenarArea(x, y);
            return;
        }

        if (herramienta === 'texto') {
            dibujando = false;
            textoX = x;
            textoY = y;
            // Marcamos el punto donde se insertará el texto
            previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
            dibujarPuntoGuia(previewCtx, textoX, textoY);
            const inputTexto = document.getElementById('textoContenido');
            if (inputTexto) inputTexto.value = '';
            abrirModal(modalTexto);
            if (inputTexto) setTimeout(() => inputTexto.focus(), 50);
            return;
        }

        if (herramienta === 'goma') {
            dibujando = true;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = colorFondo;
            ctx.lineWidth = grosor;
            ctx.lineCap = 'round';
            ctx.stroke();
            return;
        }

        if (herramienta === 'seleccionar') {
            ocultarSeleccion();
            dibujando = true;
            mostrarSeleccion(x, y, 0, 0);
            return;
        }

        if (herramienta === 'pegar' && portapapeles && baseAntesDePegar) {
            dibujando = true;
            arrastrandoPegado = true;
            if (seleccionActiva && x >= seleccionActiva.x && x <= seleccionActiva.x + seleccionActiva.w &&
                y >= seleccionActiva.y && y <= seleccionActiva.y + seleccionActiva.h) {
                pegadoOffsetX = x - seleccionActiva.x;
                pegadoOffsetY = y - seleccionActiva.y;
            } else {
                pegadoOffsetX = Math.round(portapapeles.width / 2);
                pegadoOffsetY = Math.round(portapapeles.height / 2);
            }
            moverAccion(x, y);
            return;
        }

        iniciarAccionBase(x, y);
    };

    moverAccion = function(x, y) {
        coordenadas.innerHTML = 'x : ' + x + ' | y : ' + y;

        if (herramienta === 'rellenar' || herramienta === 'texto') {
            return;
        }

        if (herramienta === 'goma' && dibujando) {
            ctx.beginPath();
            ctx.moveTo(xUltimo, yUltimo);
            ctx.lineTo(x, y);
            ctx.strokeStyle = colorFondo;
            ctx.lineWidth = grosor;
            ctx.lineCap = 'round';
            ctx.stroke();
            xUltimo = x;
            yUltimo = y;
            return;
        }

        if (herramienta === 'seleccionar' && dibujando) {
            const sx = Math.min(xInicio, x);
            const sy = Math.min(yInicio, y);
            const sw = Math.abs(x - xInicio);
            const sh = Math.abs(y - yInicio);
            mostrarSeleccion(sx, sy, sw, sh);
            return;
        }

        if (herramienta === 'pegar' && arrastrandoPegado && portapapeles && baseAntesDePegar) {
            const nx = Math.max(0, Math.min(canvas.width - portapapeles.width, x - pegadoOffsetX));
            const ny = Math.max(0, Math.min(canvas.height - portapapeles.height, y - pegadoOffsetY));
            ctx.putImageData(baseAntesDePegar, 0, 0);
            ctx.putImageData(portapapeles, nx, ny);
            seleccionActiva = { x: nx, y: ny, w: portapapeles.width, h: portapapeles.height };
            mostrarSeleccion(nx, ny, portapapeles.width, portapapeles.height);
            return;
        }

        moverAccionBase(x, y);
    };

    finalizarAccion = function(x, y) {
        if (herramienta === 'rellenar' || herramienta === 'texto') {
            dibujando = false;
            return;
        }

        if (herramienta === 'goma') {
            if (!dibujando) return;
            dibujando = false;
            guardarEstado();
            return;
        }

        if (herramienta === 'seleccionar') {
            if (!dibujando) return;
            dibujando = false;
            const sx = Math.max(0, Math.min(xInicio, x));
            const sy = Math.max(0, Math.min(yInicio, y));
            const ex = Math.min(canvas.width, Math.max(xInicio, x));
            const ey = Math.min(canvas.height, Math.max(yInicio, y));
            const sw = ex - sx;
            const sh = ey - sy;

            if (sw >= 4 && sh >= 4) {
                seleccionActiva = { x: sx, y: sy, w: sw, h: sh };
                mostrarSeleccion(sx, sy, sw, sh);
                infoHerramienta.innerHTML = 'Selección activa: ' + sw + ' × ' + sh + ' px';
            } else {
                ocultarSeleccion();
                infoHerramienta.innerHTML = 'Herramienta: Seleccionar';
            }
            return;
        }

        if (herramienta === 'pegar' && arrastrandoPegado) {
            dibujando = false;
            arrastrandoPegado = false;
            // Actualizamos el último paso del historial con la posición definitiva del pegado
            if (indiceHistorial >= 0) {
                historial[indiceHistorial].imagen = ctx.getImageData(0, 0, canvas.width, canvas.height);
            }
            return;
        }

        if (herramienta === 'curva') {
            const estabaAjustando = curvaAjustando;
            finalizarAccionBase(x, y);
            if (estabaAjustando) {
                guardarEstado();
            }
            return;
        }

        const estabaDibujando = dibujando;
        finalizarAccionBase(x, y);
        if (estabaDibujando) {
            guardarEstado();
        }
    };

    // Lógica del modal de Texto (usando fillText y font de Canvas 2D)
    function insertarTextoEnLienzo() {
        const texto = document.getElementById('textoContenido').value;
        const tamano = parseInt(document.getElementById('textoTamano').value, 10) || 28;
        const fuente = document.getElementById('textoFuente').value || 'Arial, sans-serif';
        const negrita = document.getElementById('textoNegrita').checked;

        previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);

        if (texto && texto.trim() !== '') {
            ctx.save();
            ctx.fillStyle = color;
            ctx.font = (negrita ? 'bold ' : '') + tamano + 'px ' + fuente;
            ctx.textBaseline = 'middle';
            ctx.fillText(texto, textoX, textoY);
            ctx.restore();
            guardarEstado();
        }
        cerrarModal(modalTexto);
    }

    const btnConfirmarTexto = document.getElementById('btnConfirmarTexto');
    if (btnConfirmarTexto) {
        btnConfirmarTexto.addEventListener('click', insertarTextoEnLienzo);
    }

    const inputTextoContenido = document.getElementById('textoContenido');
    if (inputTextoContenido) {
        inputTextoContenido.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                insertarTextoEnLienzo();
            }
        });
    }

    if (modalTexto) {
        modalTexto.querySelectorAll('.close-modal-btn, .btn-secondary').forEach(btn => {
            btn.addEventListener('click', () => {
                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
            });
        });
        modalTexto.addEventListener('click', (e) => {
            if (e.target === modalTexto) {
                previewCtx.clearRect(0, 0, canvasPreview.width, canvasPreview.height);
            }
        });
    }

    // Copiar, Pegar y Recortar
    function copiarSeleccion(mensaje) {
        if (!seleccionActiva) {
            infoHerramienta.innerHTML = 'Primero selecciona un área';
            return false;
        }
        portapapeles = ctx.getImageData(seleccionActiva.x, seleccionActiva.y, seleccionActiva.w, seleccionActiva.h);
        infoHerramienta.innerHTML = mensaje + ' (' + seleccionActiva.w + ' × ' + seleccionActiva.h + ' px)';
        return true;
    }

    if (btnCopiar) {
        btnCopiar.addEventListener('click', () => {
            if (copiarSeleccion('Área copiada') && window.innerWidth <= 768) {
                cerrarToolbarMobile();
            }
        });
    }

    if (btnPegar) {
        btnPegar.addEventListener('click', () => {
            if (!portapapeles) {
                infoHerramienta.innerHTML = 'Primero copia o recorta un área antes de pegar';
                return;
            }
            const fondoOriginal = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const px = Math.min(20, Math.max(0, canvas.width - portapapeles.width));
            const py = Math.min(20, Math.max(0, canvas.height - portapapeles.height));

            ctx.putImageData(portapapeles, px, py);
            seleccionActiva = { x: px, y: py, w: portapapeles.width, h: portapapeles.height };
            mostrarSeleccion(px, py, portapapeles.width, portapapeles.height);

            toolButtons.forEach(b => b.classList.remove('active'));
            herramienta = 'pegar';
            infoHerramienta.innerHTML = 'Imagen pegada: arrástrala en el lienzo para moverla';
            guardarEstado();
            baseAntesDePegar = fondoOriginal;
            if (window.innerWidth <= 768) cerrarToolbarMobile();
        });
    }

    if (btnRecortar) {
        btnRecortar.addEventListener('click', () => {
            const area = seleccionActiva;
            if (!copiarSeleccion('Área recortada')) return;

            ctx.fillStyle = colorFondo;
            ctx.fillRect(area.x, area.y, area.w, area.h);
            ocultarSeleccion();
            guardarEstado();
            if (window.innerWidth <= 768) cerrarToolbarMobile();
        });
    }

    // Transformaciones 2D: Rotar y Redimensionar / Girar (Práctica 12 adaptada al Canvas 2D)
    if (btnRotarModal) {
        btnRotarModal.addEventListener('click', () => {
            abrirModal(modalRotar);
            if (window.innerWidth <= 768) cerrarToolbarMobile();
        });
    }

    if (modalRotar) {
        const anguloManual = document.getElementById('anguloManual');
        const botonesAngulo = modalRotar.querySelectorAll('.btn-option[data-angle]');

        botonesAngulo.forEach(btn => {
            btn.addEventListener('click', () => {
                botonesAngulo.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (anguloManual) anguloManual.value = btn.dataset.angle;
            });
        });

        document.getElementById('btnAplicarRotacion').addEventListener('click', () => {
            const grados = parseFloat(anguloManual.value) || 0;
            const rad = grados * Math.PI / 180;
            const cos = Math.abs(Math.cos(rad));
            const sin = Math.abs(Math.sin(rad));

            if (seleccionActiva) {
                // Rotar solo el área seleccionada alrededor de su centro
                const { x, y, w, h } = seleccionActiva;
                const temp = document.createElement('canvas');
                temp.width = w;
                temp.height = h;
                temp.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);

                ctx.fillStyle = colorFondo;
                ctx.fillRect(x, y, w, h);

                const cx = x + w / 2;
                const cy = y + h / 2;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(rad);
                ctx.drawImage(temp, -w / 2, -h / 2);
                ctx.restore();

                const rw = Math.round(w * cos + h * sin);
                const rh = Math.round(w * sin + h * cos);
                const nx = Math.max(0, Math.round(cx - rw / 2));
                const ny = Math.max(0, Math.round(cy - rh / 2));
                const nw = Math.min(canvas.width - nx, rw);
                const nh = Math.min(canvas.height - ny, rh);

                if (nw >= 4 && nh >= 4) {
                    seleccionActiva = { x: nx, y: ny, w: nw, h: nh };
                    mostrarSeleccion(nx, ny, nw, nh);
                } else {
                    ocultarSeleccion();
                }
            } else {
                // Rotar todo el lienzo ajustando dimensiones si es necesario
                const oldW = canvas.width;
                const oldH = canvas.height;
                const temp = document.createElement('canvas');
                temp.width = oldW;
                temp.height = oldH;
                temp.getContext('2d').drawImage(canvas, 0, 0);

                const nuevoW = Math.max(10, Math.round(oldW * cos + oldH * sin));
                const nuevoH = Math.max(10, Math.round(oldW * sin + oldH * cos));

                configurarLienzo(nuevoW, nuevoH, colorFondo);
                ctx.save();
                ctx.translate(nuevoW / 2, nuevoH / 2);
                ctx.rotate(rad);
                ctx.drawImage(temp, -oldW / 2, -oldH / 2);
                ctx.restore();
            }

            guardarEstado();
            cerrarModal(modalRotar);
        });

        // Modo espejo horizontal y vertical usando scale(-1, 1) y scale(1, -1)
        function aplicarEspejo(sx, sy, etiqueta) {
            if (seleccionActiva) {
                const { x, y, w, h } = seleccionActiva;
                const temp = document.createElement('canvas');
                temp.width = w;
                temp.height = h;
                temp.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);

                ctx.fillStyle = colorFondo;
                ctx.fillRect(x, y, w, h);

                ctx.save();
                ctx.translate(x + w / 2, y + h / 2);
                ctx.scale(sx, sy);
                ctx.drawImage(temp, -w / 2, -h / 2);
                ctx.restore();
            } else {
                const w = canvas.width;
                const h = canvas.height;
                const temp = document.createElement('canvas');
                temp.width = w;
                temp.height = h;
                temp.getContext('2d').drawImage(canvas, 0, 0);

                ctx.fillStyle = colorFondo;
                ctx.fillRect(0, 0, w, h);

                ctx.save();
                ctx.translate(w / 2, h / 2);
                ctx.scale(sx, sy);
                ctx.drawImage(temp, -w / 2, -h / 2);
                ctx.restore();
            }

            guardarEstado();
            cerrarModal(modalRotar);
            infoHerramienta.innerHTML = etiqueta + ' aplicado';
        }

        const btnEspejoHorizontal = document.getElementById('btnEspejoHorizontal');
        const btnEspejoVertical = document.getElementById('btnEspejoVertical');

        if (btnEspejoHorizontal) {
            btnEspejoHorizontal.addEventListener('click', () => aplicarEspejo(-1, 1, 'Espejo horizontal'));
        }
        if (btnEspejoVertical) {
            btnEspejoVertical.addEventListener('click', () => aplicarEspejo(1, -1, 'Espejo vertical'));
        }
    }

    if (btnGirarModal) {
        btnGirarModal.addEventListener('click', () => {
            abrirModal(modalGirar);
            if (window.innerWidth <= 768) cerrarToolbarMobile();
        });
    }

    if (modalGirar) {
        const escalaOpcion = document.getElementById('escalaOpcion');
        const factorAncho = document.getElementById('factorAncho');
        const factorAlto = document.getElementById('factorAlto');

        function actualizarInputsEscala() {
            const modo = escalaOpcion.value;
            factorAncho.disabled = (modo === 'alto');
            factorAlto.disabled = (modo === 'ancho');
        }

        escalaOpcion.addEventListener('change', actualizarInputsEscala);
        actualizarInputsEscala();

        modalGirar.querySelectorAll('.scale-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const val = btn.dataset.scale;
                if (!factorAncho.disabled) factorAncho.value = val;
                if (!factorAlto.disabled) factorAlto.value = val;
            });
        });

        document.getElementById('btnAplicarEscala').addEventListener('click', () => {
            const modo = escalaOpcion.value;
            const fx = (modo === 'alto') ? 1 : Math.min(5, Math.max(0.1, (parseFloat(factorAncho.value) || 100) / 100));
            const fy = (modo === 'ancho') ? 1 : Math.min(5, Math.max(0.1, (parseFloat(factorAlto.value) || 100) / 100));

            if (seleccionActiva) {
                const { x, y, w, h } = seleccionActiva;
                const temp = document.createElement('canvas');
                temp.width = w;
                temp.height = h;
                temp.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);

                ctx.fillStyle = colorFondo;
                ctx.fillRect(x, y, w, h);

                const nw = Math.max(2, Math.round(w * fx));
                const nh = Math.max(2, Math.round(h * fy));
                ctx.drawImage(temp, 0, 0, w, h, x, y, nw, nh);

                seleccionActiva = { x, y, w: nw, h: nh };
                mostrarSeleccion(x, y, nw, nh);
            } else {
                const oldW = canvas.width;
                const oldH = canvas.height;
                const temp = document.createElement('canvas');
                temp.width = oldW;
                temp.height = oldH;
                temp.getContext('2d').drawImage(canvas, 0, 0);

                const nw = Math.max(10, Math.round(oldW * fx));
                const nh = Math.max(10, Math.round(oldH * fy));
                configurarLienzo(nw, nh, colorFondo);
                ctx.drawImage(temp, 0, 0, oldW, oldH, 0, 0, nw, nh);
            }

            guardarEstado();
            cerrarModal(modalGirar);
        });
    }

    // Módulo de Graficación (Barras y Pastel con 5 datos directamente en el canvas)
    if (btnGraficarModal) {
        btnGraficarModal.addEventListener('click', () => {
            abrirModal(modalGraficar);
            if (window.innerWidth <= 768) cerrarToolbarMobile();
        });
    }

    const btnInsertarGrafica = document.getElementById('btnInsertarGrafica');
    if (btnInsertarGrafica) {
        btnInsertarGrafica.addEventListener('click', () => {
            const tipo = document.getElementById('tipoGrafica').value;
            const titulo = document.getElementById('tituloGrafica').value.trim() || 'Reporte de Datos';

            const datos = [];
            for (let i = 1; i <= 5; i++) {
                const etiqueta = document.getElementById('lbl' + i).value.trim() || ('Dato ' + i);
                const valor = Math.max(0, parseFloat(document.getElementById('val' + i).value) || 0);
                const col = document.getElementById('col' + i).value || '#2563eb';
                datos.push({ etiqueta, valor, color: col });
            }

            const margen = Math.min(40, Math.round(canvas.width * 0.05));
            const cardX = margen;
            const cardY = margen;
            const cardW = canvas.width - margen * 2;
            const cardH = canvas.height - margen * 2;

            ctx.save();

            // Fondo limpio tipo tarjeta para la gráfica
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cardX, cardY, cardW, cardH);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2;
            ctx.strokeRect(cardX, cardY, cardW, cardH);

            // Título de la gráfica
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 20px Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(titulo, cardX + cardW / 2, cardY + 34);

            if (tipo === 'barras') {
                const maxVal = Math.max(...datos.map(d => d.valor), 1);
                const padIzq = 65;
                const padDer = 30;
                const padSup = 65;
                const padInf = 55;

                const areaX = cardX + padIzq;
                const areaY = cardY + padSup;
                const areaW = Math.max(100, cardW - padIzq - padDer);
                const areaH = Math.max(80, cardH - padSup - padInf);

                // Líneas horizontales de guía y valores del eje Y
                ctx.font = '12px Arial, sans-serif';
                ctx.lineWidth = 1;
                for (let s = 0; s <= 4; s++) {
                    const ratio = s / 4;
                    const gy = areaY + areaH - areaH * ratio;
                    ctx.strokeStyle = '#e2e8f0';
                    ctx.beginPath();
                    ctx.moveTo(areaX, gy);
                    ctx.lineTo(areaX + areaW, gy);
                    ctx.stroke();

                    ctx.fillStyle = '#64748b';
                    ctx.textAlign = 'right';
                    ctx.fillText(Math.round(maxVal * ratio), areaX - 8, gy + 4);
                }

                // Ejes principales
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(areaX, areaY);
                ctx.lineTo(areaX, areaY + areaH);
                ctx.lineTo(areaX + areaW, areaY + areaH);
                ctx.stroke();

                // Dibujo de las 5 barras
                const pasoX = areaW / datos.length;
                const anchoBarra = Math.max(16, pasoX * 0.56);

                datos.forEach((item, idx) => {
                    const alturaBarra = (item.valor / maxVal) * areaH;
                    const bx = areaX + idx * pasoX + (pasoX - anchoBarra) / 2;
                    const by = areaY + areaH - alturaBarra;

                    ctx.fillStyle = item.color;
                    ctx.fillRect(bx, by, anchoBarra, alturaBarra);

                    ctx.fillStyle = '#1e293b';
                    ctx.font = 'bold 12px Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(item.valor, bx + anchoBarra / 2, by - 6);

                    ctx.fillStyle = '#334155';
                    ctx.font = '12px Arial, sans-serif';
                    ctx.fillText(item.etiqueta, bx + anchoBarra / 2, areaY + areaH + 20, pasoX - 6);
                });
            } else {
                // Gráfica de pastel (circular) con sectores y leyenda
                const total = datos.reduce((acc, d) => acc + d.valor, 0) || 1;
                const espacioDisponibleH = cardH - 70;
                const radio = Math.max(40, Math.min(cardW * 0.24, espacioDisponibleH * 0.42));
                const cx = cardX + Math.round(cardW * 0.34);
                const cy = cardY + 55 + Math.round(espacioDisponibleH / 2);

                let anguloInicio = -Math.PI / 2;

                datos.forEach(item => {
                    const fraccion = item.valor / total;
                    const anguloPorcion = fraccion * Math.PI * 2;
                    const anguloMedio = anguloInicio + anguloPorcion / 2;

                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.arc(cx, cy, radio, anguloInicio, anguloInicio + anguloPorcion);
                    ctx.closePath();
                    ctx.fillStyle = item.color;
                    ctx.fill();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    if (fraccion >= 0.05) {
                        const tx = cx + Math.cos(anguloMedio) * (radio * 0.62);
                        const ty = cy + Math.sin(anguloMedio) * (radio * 0.62);
                        ctx.fillStyle = '#ffffff';
                        ctx.font = 'bold 12px Arial, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText(Math.round(fraccion * 100) + '%', tx, ty + 4);
                    }

                    anguloInicio += anguloPorcion;
                });

                // Leyenda lateral con los 5 datos
                const legX = cx + radio + 30;
                const legYInicio = cy - (datos.length * 30) / 2 + 10;
                const maxAnchoLeyenda = Math.max(50, cardX + cardW - legX - 30);

                ctx.textAlign = 'left';
                datos.forEach((item, idx) => {
                    const ly = legYInicio + idx * 32;
                    const porcentaje = ((item.valor / total) * 100).toFixed(1);

                    ctx.fillStyle = item.color;
                    ctx.fillRect(legX, ly - 12, 16, 16);

                    ctx.fillStyle = '#1e293b';
                    ctx.font = '13px Arial, sans-serif';
                    ctx.fillText(item.etiqueta + ': ' + item.valor + ' (' + porcentaje + '%)', legX + 24, ly, maxAnchoLeyenda);
                });
            }

            ctx.restore();
            guardarEstado();
            cerrarModal(modalGraficar);
            infoHerramienta.innerHTML = 'Gráfica insertada en el lienzo';
        });
    }
});
