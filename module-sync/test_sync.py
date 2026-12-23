import tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import sync

class GuardTests(unittest.TestCase):
    def test_guard(self):
        data=b'#!name=Demo\n[Rule]\nDOMAIN,example.org,DIRECT\n'
        with tempfile.TemporaryDirectory() as tmp, patch.object(sync,'ROOT',Path(tmp)), patch.object(sync,'download') as fetch:
            path=Path(tmp)/'modules/wetalk.sgmodule'
            path.parent.mkdir()
            path.write_bytes(data)
            old=sync.inspect(data)
            for invalid in (b'<html>',data.replace(b'DIRECT',b'REJECT'),data.replace(b'Demo',b'Other'),data+b'#!arguments=a:1\n'):
                fetch.return_value=invalid
                with self.assertRaises(ValueError):
                    sync.check('wetalk','test',old)
                self.assertEqual(path.read_bytes(),data)
            fetch.return_value=data+b'# docs\n'
            self.assertIn('modules/wetalk.sgmodule',sync.check('wetalk','test',old)[1])
            self.assertEqual(sync.check('dns','test',old)[1],{})
            path.write_bytes(b'edited')
            with self.assertRaisesRegex(ValueError,'local changes'):
                sync.check('wetalk','test',old)

if __name__=='__main__':
    unittest.main()
