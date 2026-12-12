const sendRequest = async (name) => {
  try {
    const response = await fetch("http://localhost:3000/api/v1/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email: "race@example.com",
        password: "secret123",
      }),
    });

    const data = await response.json();

    return {
      status: response.status,
      data,
    };
  } catch (error) {
    return { error: error.message };
  }
};

async function testRaceCondition() {
  const results = await Promise.all([
    sendRequest("Bob One"),
    sendRequest("Bob Two"),
  ]);

  console.log(results);
}

testRaceCondition();
