const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors()); // Permite que tu frontend local se conecte sin error de CORS
app.use(express.json());

app.post('/api/generar-rutina', async (req, res) => {
    const { age, sex, weight, height, level, goal, days, injuries } = req.body;

    // Acá en el futuro agregaremos la lista de las máquinas del gym
    const prompt = `Actúa como un entrenador personal experto.
Perfil del socio:
- Edad: ${age || 'no indicada'}
- Sexo: ${sex || 'no indicado'}
- Peso: ${weight || 'no indicado'} kg
- Altura: ${height || 'no indicada'} cm
- Nivel: ${level}
- Objetivo: ${goal}
- Días disponibles: ${days} por semana
- Lesiones o limitaciones: ${injuries || 'ninguna'}

Armá una rutina semanal óptima para este usuario.
Respondé ÚNICAMENTE con un objeto JSON válido (sin markdown, sin texto extra antes o después). 
Usa esta estructura estricta:
{
  "objetivo": "...",
  "nivel": "...",
  "diasPorSemana": ${days},
  "semanas": 4,
  "dias": [
    {
      "dia": "Día 1",
      "nombre": "...",
      "enfoque": "...",
      "ejercicios": [
        {"nombre": "...", "series": 4, "reps": "10-12", "descanso": "90s", "nota": "..."}
      ]
    }
  ],
  "consejos": ["...", "..."]
}`;

    try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': process.env.ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-5',
                max_tokens: 4000, // Le damos espacio de sobra para que no se quede sin "tinta"
                messages: [{ role: 'user', content: prompt }]
            })
        });

        const data = await response.json();
        
        if (!response.ok) {
            console.log("Detalle completo del error:", data);
            throw new Error(data.error?.message || "Error en la API de Anthropic");
        }

        const textResponse = data.content[0].text;
        
        // --- NUEVO BLOQUE DE LIMPIEZA A PRUEBA DE BALAS ---
        // Buscamos exactamente dónde empieza el primer '{' y dónde termina el último '}'
        const inicioJson = textResponse.indexOf('{');
        const finJson = textResponse.lastIndexOf('}');
        
        if (inicioJson === -1 || finJson === -1) {
            console.log("Respuesta cruda de la IA:", textResponse);
            throw new Error("La IA no devolvió un formato JSON válido");
        }

        // Recortamos solo la parte que nos interesa
        const jsonLimpio = textResponse.substring(inicioJson, finJson + 1);
        const rutinaParseada = JSON.parse(jsonLimpio);
        // --------------------------------------------------

        res.json(rutinaParseada);

    } catch (error) {
        console.error("Error en el servidor:", error);
        res.status(500).json({ error: "No se pudo generar la rutina" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor de IA corriendo en http://localhost:${PORT}`);
});