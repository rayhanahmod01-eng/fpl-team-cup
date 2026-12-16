
export default async function handler(req, res) {
  const { id, gw } = req.query;

  if (!/^\d+$/.test(id || "") ||
      !/^\d+$/.test(gw || "") ||
      Number(gw) < 1 || Number(gw) > 38) {
    return res.status(400).json({
      error: "Enter a valid FPL ID and gameweek (1-38)."
    });
  }

  try {
    const response = await fetch(
      `https://fantasy.premierleague.com/api/entry/${id}/history/`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 FPL-Team-Cup"
        }
      }
    );

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Could not retrieve this FPL manager."
      });
    }

    const history = await response.json();
    const event = history.current?.find(
      item => item.event === Number(gw)
    );

    if (!event) {
      return res.status(404).json({
        error: "No score available for this gameweek yet."
      });
    }

    return res.status(200).json({
      managerId: Number(id),
      gameweek: Number(gw),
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
