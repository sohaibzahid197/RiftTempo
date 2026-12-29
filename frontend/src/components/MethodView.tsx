import { loadIndex } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { Loading } from './ui'

export function MethodView() {
  const idx = useAsync(loadIndex, [])
  return (
    <div className="page prose">
      <div className="eyebrow">Method and limits</div>
      <h1>What RiftTempo measures, and what it does not</h1>
      <h2>Source</h2>
      <p>
        Official GRID series event feeds for League of Legends from the Sky's The Limit 2026 starter repository, read locally.
        Each GRID event carries the game clock and every player's position and the teams' net worth after the event, which is
        what makes objective windows possible.
      </p>
      {idx.status === 'ready' && idx.data.demo && (
        <>
          <h2>What this hosted demo holds</h2>
          <p>
            Team and league statistics for all {idx.data.gamesIncluded} games, and {idx.data.demo.games} short match excerpts: the
            2026 games where Cloud9 Kia took a dragon within a minute of an enemy Baron. Full match files stay out of the demo to
            respect the data licence. The full version runs on your computer from the GitHub repository and opens every window.
          </p>
        </>
      )}
      <h2>Objective window</h2>
      <ul>
        <li>
          <b>Take time</b>: the game clock on GRID's <code>player-completed-slay…</code> event. Void Grub takes within 60 s of
          each other are one camp.
        </li>
        <li>
          <b>Location</b>: the recorded position of the player credited with the take.
        </li>
        <li>
          <b>Near</b>: alive and within 2,500 map units of that location. Alive is tracked from kill and respawn events.
        </li>
        <li>
          <b>Moments</b>: 60, 30 and 15 seconds before the take and the take itself. Each uses the latest position snapshot at
          or before that moment; if it is more than 10 s old the moment is shown as unavailable rather than estimated.
        </li>
        <li>
          <b>Window</b>: 90 s before the first take to 30 s after the last, for counting kills and structures.
        </li>
      </ul>
      <h2>Finding labels</h2>
      <ul>
        <li>
          <b>Observed</b>: a count of recorded events, such as who took each objective, shown with its 95% Wilson interval.
        </li>
        <li>
          <b>Calculated</b>: a rate that depends on one of the definitions above (near, alive, gold behind, within 60 s), shown
          with its 95% Wilson interval.
        </li>
        <li>
          <b>Association</b>: two measures that move together. Gold, timers, draft and side are not controlled for, so these
          are never cause and effect.
        </li>
      </ul>
      <p>Findings need at least 5 cases. Sample size labels: under 5 insufficient, 5–9 low, 10–24 moderate, 25+ solid.</p>
      <h2>League comparison</h2>
      <ul>
        <li>
          <b>League</b>: the same measure pooled over every team in the selected period, including this one. Secure rates use
          the median team instead (teams with 10+ windows), because a pooled secure rate is always about 50%.
        </li>
        <li>
          <b>Stands out</b>: the league value lies outside the team's 95% interval, with at least 25 cases. With many measures
          per team, some will stand out by chance, so treat it as where to look first.
        </li>
        <li>
          <b>Dragon Soul</b>: a team's fourth elemental drake in a game, counted from the takes.
        </li>
        <li>
          <b>Baron trade</b>: the opponent took Baron and the team took a dragon or Elder within 60 s before or after it.
        </li>
        <li>
          <b>Player setup</b>: how often a player was near 30 s before the objectives the team secured, in games they played.
        </li>
      </ul>
      <h2>What the data cannot tell you</h2>
      <ul>
        <li>Vision: wards are not in the feed, so RiftTempo never claims vision control.</li>
        <li>Intent: a team being near a pit is not proof it planned to take it.</li>
        <li>Roles: the feed has no role field, so players are shown by name only.</li>
        <li>Contests that ended without a take: windows exist only where an objective was taken.</li>
        <li>Spawn timers: objective spawn times are not used; windows start from the take.</li>
      </ul>
      <h2>Exclusions</h2>
      {idx.status === 'ready' ? (
        <p>
          {idx.data.skipped.length} game records were excluded, all because the feed held no usable roster (draft-only or
          placeholder records not listed in GRID's own games table). {idx.data.gamesIncluded} games remain.
        </p>
      ) : (
        <Loading />
      )}
    </div>
  )
}
