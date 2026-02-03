const Anthropic = require("@anthropic-ai/sdk").default;

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  // Check for API key
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "API key not configured. Please add ANTHROPIC_API_KEY to your Netlify environment variables.",
      }),
    };
  }

  try {
    const { prompt } = JSON.parse(event.body);

    if (!prompt) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Prompt is required" }),
      };
    }

    const client = new Anthropic({
      apiKey: apiKey,
    });

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `I'm coloring a picture of: ${prompt}

Suggest 8 colors that would be perfect for coloring this image. For each color, provide:
1. A descriptive name
2. The exact hex code

Return ONLY a JSON array in this exact format, no other text:
[{"name": "Sky Blue", "hex": "#87CEEB"}, {"name": "Forest Green", "hex": "#228B22"}]

Choose colors that:
- Are harmonious together
- Match the theme/subject matter
- Include a mix of main colors and accent colors
- Are vibrant enough to look good in a coloring page`
        }
      ]
    });

    // Parse the response to extract colors
    const text = response.content[0].text.trim();
    
    // Try to extract JSON from the response
    let colors;
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        colors = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Parse error:", parseError, "Response:", text);
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Failed to parse color suggestions",
        }),
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        success: true,
        colors: colors,
      }),
    };

  } catch (error) {
    console.error("Error:", error);
    
    const errorMessage = error.message || "Failed to process request";
    const statusCode = error.status || 500;
    
    return {
      statusCode: statusCode,
      body: JSON.stringify({
        error: errorMessage,
      }),
    };
  }
};
