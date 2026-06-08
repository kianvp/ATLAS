import { useNavigate } from "react-router-dom";
import ProgressBar from "./ProgressBar";
import RiskBadge from "./RiskBadge";
import { riskColor } from "../api";
import { IconClock, IconLayers, IconUsers, IconPin } from "./Icons";

export default function ProjectCard({ project, index = 0 }) {
  const navigate = useNavigate();
  const { risk } = project;
  const c = riskColor(risk.level);

  return (
    <button
      onClick={() => navigate(`/project/${project.id}`)}
      style={{ animationDelay: `${index * 60}ms` }}
      className="card group animate-fade-in p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover"
    >
      {/* header */}
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="text-lg font-bold text-brand-navy">{project.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-brand-navy/50">
            <IconPin size={13} /> {project.location}
          </p>
        </div>
        <RiskBadge level={risk.level} score={risk.score} />
      </div>

      {/* progress */}
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-brand-navy/60">
          <span>Progress</span>
          <span className="font-bold text-brand-navy">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} planned={project.plannedProgress} color={c.hex} />
      </div>

      {/* stats */}
      <div className="grid grid-cols-3 gap-2">
        <Stat icon={IconLayers} label="Floors" value={`${project.completedFloors}/${project.totalFloors}`} />
        <Stat icon={IconUsers} label="Workers" value={`${project.workers}/${project.expectedWorkers}`} />
        <Stat
          icon={IconClock}
          label="Est. delay"
          value={`${risk.predictedDelayDays}d`}
          accent={risk.level !== "Green"}
        />
      </div>
    </button>
  );
}

function Stat({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-xl bg-brand-gray px-2.5 py-2">
      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-brand-navy/40">
        <Icon size={12} /> {label}
      </div>
      <div className={`mt-0.5 text-sm font-bold ${accent ? "text-risk-red" : "text-brand-navy"}`}>
        {value}
      </div>
    </div>
  );
}
