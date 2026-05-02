const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));

const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";
const REG_NO = "AP23110010013"; // 🔴 CHANGE THIS

// wait function (5 seconds delay)
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const seenKeys = new Set();   // for duplicate checking
  const scores = {};            // store participant scores

  console.log("Starting 10 polls...\n");

  for (let poll = 0; poll <= 9; poll++) {
    const url = `${BASE_URL}/quiz/messages?regNo=${REG_NO}&poll=${poll}`;

    try {
      const response = await fetch(url);
      const data = await response.json();

      console.log(`Poll ${poll} → ${data.events?.length || 0} events`);

      for (const event of data.events || []) {
        const key = `${event.roundId}_${event.participant}`;

        // check duplicate
        if (seenKeys.has(key)) {
          console.log(`  Skipped duplicate: ${key}`);
          continue;
        }

        seenKeys.add(key);

        // add score
        scores[event.participant] =
          (scores[event.participant] || 0) + event.score;

        console.log(`  Added: ${event.participant} +${event.score}`);
      }
    } catch (error) {
      console.error(`Error in poll ${poll}:`, error.message);
    }

    // wait 5 seconds before next poll
    if (poll < 9) {
      console.log("Waiting 5 seconds...\n");
      await sleep(5000);
    }
  }

  // create leaderboard
  const leaderboard = Object.entries(scores)
    .map(([participant, totalScore]) => ({ participant, totalScore }))
    .sort((a, b) => b.totalScore - a.totalScore);

  // total score
  const totalScore = leaderboard.reduce((sum, item) => sum + item.totalScore, 0);

  console.log("\n===== FINAL LEADERBOARD =====");
  leaderboard.forEach((p, i) => {
    console.log(`${i + 1}. ${p.participant}: ${p.totalScore}`);
  });

  console.log("\nTotal Score:", totalScore);

  // submit leaderboard
  console.log("\nSubmitting result...");

  try {
    const response = await fetch(`${BASE_URL}/quiz/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        regNo: REG_NO,
        leaderboard: leaderboard
      })
    });

    const result = await response.json();

    console.log("\n===== SUBMISSION RESULT =====");
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("Submission error:", error.message);
  }
}

// run program
main();