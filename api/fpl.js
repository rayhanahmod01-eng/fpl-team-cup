
export default async function handler(req, res) {
  const { id, gw } = req.query;

  if (
    !/^\d+$/.test(id || "") ||
    !/^\d+$/.test(gw || "") ||
    Number(gw) < 14 ||
    Number(gw) > 38
  ) {
    return res.status(400).json({
      error: "Enter a valid FPL ID and gameweek (14-38)."
    });
  }

  const headers = {
    "User-Agent": "Mozilla/5.0 FPL-Team-Cup"
  };

  try {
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

    const selectedGW = Number(gw);

    const event = history.current?.find(
      item => item.event === selectedGW
    );

    if (!event) {
      return res.status(404).json({
        error: "No score available for this gameweek yet."
      });
    }

    const tournamentEvents = history.current.filter(
      item => item.event >= 14 && item.event <= selectedGW
    );

    const cumulativePoints = tournamentEvents.reduce(
      (total, item) =>
        total + item.points - (item.event_transfers_cost || 0),
      0
    );

    return res.status(200).json({
      managerId: Number(id),
      managerName: profile.name,
      gameweek: selectedGW,
      points: event.points - (event.event_transfers_cost || 0),
      grossPoints: event.points,
      transferCost: event.event_transfers_cost || 0,
      cumulativePoints
    });

  } catch (error) {
    return res.status(500).json({
      error: "FPL data is temporarily unavailable."
    });
  }
}
