export default function AcceptEventInvite() {
  const [title, setTitle] = useState("Loading...");
  const [description, setDescription] = useState("Loading...");
  const [startDate, setStartDate] = useState("Loading...");
  const navigate = useNavigate();
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const eventId = window.location.pathname.split("/")[2];
  const { myCalendars, otherCalendars, integratedCalendars } = useSelector(
    (state) => state.calendars
  );

  useEffect(() => {
    async function loadUserData() {
      if (!user.isAuthenticated) {
        await dispatch(fetchUserData());
      }
    }
    loadUserData();
  }, []);
  useEffect(() => {
    async function fetchEvent() {
      const eventData = await getInvitedEvent(eventId);
      setTitle(eventData.data.title);
      setDescription(eventData.data.description);
      setStartDate(eventData.data.startDate);
    }
    fetchEvent();
  }, []);

  useEffect(() => {
    async function getCalendars() {
      if (user.userId && myCalendars.length === 0) {
        await dispatch(fetchCalendars(user.userId));
      }
    }
    getCalendars();
  }, [dispatch, user.isAuthenticated, user.userId, myCalendars.length]);

  const acceptInvitation = async () => {
    //TODO : Implement possibility for user to choose calendar
    const calendar = myCalendars.find((c) => c.defaultCalendar);
    try {
      const result = await acceptEventInvitation(eventId, calendar._id);
      if (isSuccessResponse(result)) {
        navigate("/calendar");
      }
    } catch (e) {
      console.error("Error accepting invitation:", e);
    }
  };
  return (
    <div className="ml-40 mt-10">
      <h2 className="text-[#a7a9a8] font-extralight">
        You are invited to {title}
      </h2>
      <div className="text-[#a7a9a8] font-extralight">
        <br />
        Start date: {new Date(startDate).toLocaleString()}
        {description && (
          <>
            <br />
            Description: {description}
          </>
        )}
      </div>
      <button
        className="mt-4 px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium"
        onClick={acceptInvitation}
      >
        Accept
      </button>
    </div>
  );
}
