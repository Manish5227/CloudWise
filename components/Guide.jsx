import { SYSTEM as cfg } from '../lib/config.mjs'
import { money } from '../lib/format.mjs'
import { BookOpen, MapPin, Calculator, Info } from 'lucide-react'

export function RateCard() {
  return (
    <>
      <p>
        Fictional ABES Cloud prices for a {cfg.days}-day month. These numbers simulate costs in
        Indian rupees.
      </p>
      <div className="scroll-table">
        <table>
          <thead>
            <tr>
              <th>Resource</th>
              <th>Price</th>
              <th>Capacity</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(cfg.vms).map((v) => (
              <tr key={v.name}>
                <td>
                  {v.name} · {v.cpu} vCPU, {v.ram} GB
                </td>
                <td>{money(v.rate)}/h</td>
                <td>{v.capacity} req/s</td>
              </tr>
            ))}
            <tr>
              <td>Reserved VM</td>
              <td>
                {cfg.reservedDiscount * 100}% off · {cfg.days * 24}h
              </td>
              <td>Same as VM</td>
            </tr>
            <tr>
              <td>PaaS instance</td>
              <td>{money(cfg.paas.rate)}/h</td>
              <td>{cfg.paas.capacity} req/s</td>
            </tr>
            <tr>
              <td>SaaS</td>
              <td>{money(cfg.saasPerUser)}/user/mo</td>
              <td>Unlimited</td>
            </tr>
            <tr>
              <td>On-premise</td>
              <td>{money(cfg.onsite.price)} upfront</td>
              <td>{cfg.onsite.capacity} req/s</td>
            </tr>
            <tr>
              <td>Storage</td>
              <td>{money(cfg.storageGB)}/GB/mo</td>
              <td>—</td>
            </tr>
            <tr>
              <td>Data out</td>
              <td>{money(cfg.transferGB)}/GB</td>
              <td>—</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Each on-premise server is spread over {cfg.onsite.months} months, plus{' '}
        {money(cfg.onsite.upkeep)} in monthly upkeep. The rate card has no separate local storage or
        transfer charge.
      </p>
    </>
  )
}
export function Guide({ result }) {
  const r = result?.recommendation
  return (
    <div className="guide">
      {r && (
        <div className="panel answer">
          <h2>
            {r.service} + {r.deployment} cloud
          </h2>
          <p>
            {r.reason} {r.location}
          </p>
        </div>
      )}
      <div className="optimise">
        <section className="panel">
          <h2>
            <BookOpen />
            Service model
          </h2>
          <p>Use the first matching rule.</p>
          <ol>
            <li>
              <b>IaaS</b> if you need OS-level access. You manage the VM and its operating system.
            </li>
            <li>
              <b>SaaS</b> if data can leave campus and the subscription for all users costs no more
              than PaaS compute. This assumes a suitable ready-made app exists.
            </li>
            <li>
              <b>PaaS</b> otherwise. Deploy your application while the platform manages the runtime.
            </li>
          </ol>
          <p>
            The cheapest plan can differ from the recommended fit. The comparison shows every
            option, including incompatible ones.
          </p>
        </section>
        <section className="panel">
          <h2>
            <MapPin />
            Deployment model
          </h2>
          <p>Data location takes priority over sharing.</p>
          <ol>
            <li>
              <b>Private</b> for on-campus data with OS control.
            </li>
            <li>
              <b>Hybrid</b> for on-campus data without OS control. Keep the database local and run
              only eligible logic in the cloud.
            </li>
            <li>
              <b>Community</b> when institutions share governance and data can leave campus.
            </li>
            <li>
              <b>Public</b> for the remaining workloads.
            </li>
          </ol>
          <p>
            Costs are standardised reference prices. The rate card does not price a private or
            hybrid integration separately.
          </p>
        </section>
      </div>
      <section className="panel">
        <h2>
          <Calculator />
          Cost and scaling assumptions
        </h2>
        <p>
          Each hour needs at least {cfg.minimum} instance. Divide requests per second by capacity ×{' '}
          {cfg.target * 100}%, then round up. Repeat the day {cfg.days} times.
        </p>
        <p>
          On-demand and PaaS use planned instance-hours. Reserved IaaS runs at the daily peak for{' '}
          {cfg.days * 24} hours. Cloud plans include storage and transfer, even for SaaS. The
          on-premise plan buys enough servers to cover the peak at the same utilisation target.
        </p>
        <p>
          Scaling up takes {cfg.delayHours} hour. A reactive controller starts each hour with
          capacity from earlier demand, including the previous evening at midnight. It releases
          unneeded instances immediately. A target miss means too little headroom. An SLA breach
          means even full physical capacity cannot serve the traffic.
        </p>
        <p>
          Waste is unused instance-hours divided by fixed peak instance-hours. Savings compare fixed
          peak with planned scaling. The mixed plan checks each distinct demand level as a possible
          reservation. Break-even compares the upfront purchase plus upkeep against cumulative cloud
          spend.
        </p>
      </section>
      <section className="panel">
        <h2>
          <Info />
          ABES Cloud rate card
        </h2>
        <RateCard />
      </section>
    </div>
  )
}
