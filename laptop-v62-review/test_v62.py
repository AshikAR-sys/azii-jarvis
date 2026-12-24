import tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import jarvis_laptop as J

class LastActivity(unittest.TestCase):
    def test_verified_activity_survives_recall_without_cloud(self):
        with tempfile.TemporaryDirectory() as d, patch.object(J,"WORK",Path(d)):
            J.step_reset()
            J.record_last_activity({"provider":"local","verified":True,"plan":{"intent":"open_folder","args":{"folder":"Downloads"}}},"success")
            for text in ("last task", "what did you do last", "last-la enna panna", "லாஸ்ட்டா என்ன பண்ண"):
                with patch.object(J,"ask_ai",side_effect=AssertionError("must be offline memory")):
                    result=J.handle_chat(text)
                self.assertEqual(result["provider"],"local-memory")
                self.assertIn("Downloads",result["reply"])
            J.record_last_activity({"provider":"local","verified":False,"plan":{"intent":"security_status"}},"success")
            self.assertIn("Downloads",J.last_activity_reply())
    def test_memory_empty(self):
        with tempfile.TemporaryDirectory() as d, patch.object(J,"WORK",Path(d)):
            self.assertIn("record illa",J.last_activity_reply())
    def test_no_windows_raise(self):
        with patch.object(J,"is_windows",return_value=False):
            self.assertFalse(J.raise_zoha_window()["ok"])
    def test_no_stale_tts_completion(self):
        self.assertNotIn("timer=setTimeout(finish,Math.min",J.HTML)
        self.assertIn("u.onend=endVoice",J.HTML)
        self.assertEqual(J.HTML.count("async function startClap()"),1)
if __name__=="__main__":unittest.main()
