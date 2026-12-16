export default function AttendanceProgress({ current = 1, total = 2 }) {
  return (
    <span
      className="attendance-step"
      aria-label={`Attendance progress. Step ${current} of ${total}.`}
    >
      Step {current} of {total}
    </span>
  )
}
