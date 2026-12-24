import { AccessDeniedState } from "@/components/layout/AccessDeniedState";

export default function Forbidden() {
  return (
    <div className="page">
      <main className="page-main">
        <div className="container">
          <AccessDeniedState />
        </div>
      </main>
    </div>
  );
}
