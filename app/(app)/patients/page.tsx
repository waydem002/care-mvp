import { getPatients } from "@/lib/queries";
import PatientForm from "@/components/PatientForm";
import PatientRow from "@/components/PatientRow";

export default async function PatientsPage() {
  const patients = await getPatients();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-ink">Patients</h1>

      <div className="mb-8">
        <PatientForm />
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-paper text-xs font-medium uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Pflegegrad</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {patients.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted">
                  No patients yet — add the first one above.
                </td>
              </tr>
            )}
            {patients.map((p) => (
              <PatientRow key={p.id} patient={p} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
