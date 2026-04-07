const axios = require('axios');

async function getTokenPrice(tokenId) {
  try {
    const res = await axios.get(
      `https://clob.polymarket.com/book?token_id=${tokenId}`
    );

    const data = res.data;

    const bestBid = Number(data.bids?.[0]?.price || 0);
    const bestAsk = Number(data.asks?.[0]?.price || 1);

    // Mid price = real probability
    const mid = (bestBid + bestAsk) / 2;

    return {
      bid: bestBid,
      ask: bestAsk,
      mid
    };

  } catch (err) {
    console.error("Error fetching book:", err.message);
    return { bid: 0, ask: 0, mid: 0 };
  }
}

(async () => {
  const tokenIds = [
    "22753499667738376702505619374597078625628622479268916534530833831201420728487",
    "54217641490701848507751565017119314597630862830369393956229054162496356308586"
  ];

  const [up, down] = await Promise.all([
    getTokenPrice(tokenIds[0]),
    getTokenPrice(tokenIds[1])
  ]);

  console.log("UP:", up);
  console.log("DOWN:", down);
})();