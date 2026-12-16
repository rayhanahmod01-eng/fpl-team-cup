
export default async function handler(req, res) {
  const { id, gw } = req.query;

  // Validate FPL ID and Gameweek
  if (
    !/^\d+$/.test(id || "") ||
    !/^\d+$/.test(gw || "") ||
    Number(gw) < 1 ||
    Number(gw) > 38
  ) {
    return res.status(400).json({
      error: "Enter a valid FPL ID and gameweek (1-38)."
    });
  }

  const headers = {
    "User-Agent": "Mozilla/5.0 FPL-Team-Cup"
  };

  try {
    // Get manager history and profile together
    const [historyResponse, profileResponse] = await Promise.all([
      fetch(
        `https://fantasy.premierleague.com/api/entry/${id}/history/`,
        { headers }
      ),
      fetch(
        `https://fantasy.premierleague.com/api/entry/${id}/`,
        { headers }
      )
    ]);

    if (!historyResponse.ok || !profileResponse.ok) {
      return res.status(404).json({
        error: "Could not retrieve this FPL manager."
      });
    }

    const [history, profile] = await Promise.all([
      historyResponse.json(),
      profileResponse.json()
    ]);

    // Find selected Gameweek
    const event = history.current?.find(
      item => item.event === Number(gw)
    );

    if (!event) {
      return res.status(404).json({
        error: "No score available for this gameweek yet."
      });
    }

    // Return manager name and score
    return res.status(200).json({
      managerId: Number(id),

      // Automatically retrieved FPL team name
      managerName: profile.name,

      gameweek: Number(gw),

      // Net points after transfer deductions
      points: event.points - (event.event_transfers_cost || 0),

      grossPoints: event.points,

      transferCost: event.event_transfers_cost || 0,

      totalPoints: event.total_points
    });

  } catch (error) {
    return res.status(500).json({
      error: "FPL data is temporarily unavailable."
    });
  }
}
