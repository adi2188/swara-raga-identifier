import unittest
import torch
from spectral_cnn import aligned, contrast
from vgg_probe import bank


class Checks(unittest.TestCase):
    def test_register(self):
        a = torch.arange(192).repeat(12,2,1)
        x = aligned(a,torch.arange(12))
        self.assertEqual(x.shape,(12,7,2,24))
        for pc in range(12):
            self.assertTrue(torch.equal(x[pc,:,0].flatten(),torch.arange(168)+pc*2))

    def test_rivals(self):
        y = torch.arange(4).repeat_interleave(2)
        groups = torch.arange(8)
        paired = (y[:,None]+y==1)
        z = torch.eye(8,requires_grad=True)
        standard = contrast(z,y,groups,paired,False)
        mined = contrast(z,y,groups,torch.zeros_like(paired),True)
        hard = contrast(z,y,groups,paired,True)
        self.assertTrue(standard<mined<hard)
        hard.backward()
        self.assertTrue(torch.isfinite(z.grad).all())

    def test_mel(self):
        self.assertEqual(bank.shape,(257,64))
        self.assertTrue((bank.sum(0)>0).all())


if __name__=='__main__':
    unittest.main()
