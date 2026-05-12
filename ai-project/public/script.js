async function askAI() {
    const question = document.getElementById("question").value;
    const resultDiv = document.getElementById("result");

    resultDiv.innerHTML = "Loading...";

    try {
        const response = await fetch("/ask-ai", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question
            })
        });

        const data = await response.json();

        resultDiv.innerHTML = `
            <h3>Answer:</h3>
            <p>${data.answer}</p>
            <small>Response Source: ${data.source}</small>
        `;

    } catch (error) {
        resultDiv.innerHTML = "Error occurred";
    }
}
